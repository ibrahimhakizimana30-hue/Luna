-- ===========================================================================
-- Corbeille : supprimer des messages et des appels, puis les restaurer
-- pendant 30 jours. Après 30 jours (ou « Supprimer définitivement »),
-- ils ne reviennent plus.
--
-- - « Supprimer pour moi » : le message ou l'appel disparaît seulement pour
--   vous ; votre correspondant le garde.
-- - « Supprimer pour tous » (vos propres messages) : le texte est effacé du
--   serveur ; les deux personnes voient « Message supprimé ». Pas de corbeille.
-- - Quand les deux personnes ont supprimé définitivement un message ou un
--   appel, il est effacé du serveur.
-- Les transactions d'argent ne sont jamais supprimables (preuve en cas de litige).
-- ===========================================================================

-- Message supprimé pour tous : texte effacé, date de suppression gardée
alter table public.messages add column deleted_at timestamptz;
alter table public.messages alter column body drop not null;
alter table public.messages drop constraint messages_body_check;
alter table public.messages add constraint messages_body_check check (
  (deleted_at is null and body is not null and char_length(body) between 1 and 2000)
  or (deleted_at is not null and body is null)
);

-- Une entrée de la corbeille = une suppression (un message, une conversation,
-- un appel ou tout l'historique des appels)
create table public.trash (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('message', 'conversation', 'call', 'calls')),
  other_id uuid references public.profiles (id) on delete set null,
  deleted_at timestamptz not null default now()
);
create index trash_user_idx on public.trash (user_id, deleted_at desc);

-- Messages et appels masqués pour une personne.
-- trash_id renseigné : encore dans la corbeille (restaurable).
-- trash_id vide : supprimé définitivement pour cette personne.
create table public.hidden_messages (
  user_id uuid not null references public.profiles (id) on delete cascade,
  message_id uuid not null references public.messages (id) on delete cascade,
  trash_id uuid references public.trash (id) on delete set null,
  primary key (user_id, message_id)
);
create index hidden_messages_trash_idx on public.hidden_messages (trash_id);
create index hidden_messages_message_idx on public.hidden_messages (message_id);

create table public.hidden_calls (
  user_id uuid not null references public.profiles (id) on delete cascade,
  call_id uuid not null references public.calls (id) on delete cascade,
  trash_id uuid references public.trash (id) on delete set null,
  primary key (user_id, call_id)
);
create index hidden_calls_trash_idx on public.hidden_calls (trash_id);
create index hidden_calls_call_idx on public.hidden_calls (call_id);

-- Accès uniquement par les fonctions ci-dessous
alter table public.trash enable row level security;
alter table public.hidden_messages enable row level security;
alter table public.hidden_calls enable row level security;
revoke all on public.trash, public.hidden_messages, public.hidden_calls from anon, authenticated;

-- Un appel qui sonne encore ou qui est en cours ne peut pas être supprimé
create or replace function private.call_in_progress(p_status text, p_created timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (p_status = 'ringing' and not private.call_ring_expired(p_created))
      or (p_status = 'accepted' and p_created > now() - interval '12 hours');
$$;

-- Vide les entrées de plus de 30 jours, puis efface du serveur ce que les
-- deux personnes ont supprimé définitivement. p_user limite le travail à
-- une personne (null : tout le monde, pour la tâche quotidienne).
create or replace function private.trash_cleanup(p_user uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.trash t
    where t.deleted_at < now() - interval '30 days'
      and (p_user is null or t.user_id = p_user);

  delete from public.messages m
    where (p_user is null or m.sender_id = p_user or m.recipient_id = p_user)
      and exists (select 1 from public.hidden_messages h
                  where h.message_id = m.id and h.user_id = m.sender_id and h.trash_id is null)
      and exists (select 1 from public.hidden_messages h
                  where h.message_id = m.id and h.user_id = m.recipient_id and h.trash_id is null);

  delete from public.calls c
    where (p_user is null or c.caller_id = p_user or c.callee_id = p_user)
      and exists (select 1 from public.hidden_calls h
                  where h.call_id = c.id and h.user_id = c.caller_id and h.trash_id is null)
      and exists (select 1 from public.hidden_calls h
                  where h.call_id = c.id and h.user_id = c.callee_id and h.trash_id is null);
end;
$$;

-- ---------------------------------------------------------------------------
-- Supprimer (mettre à la corbeille)
-- ---------------------------------------------------------------------------

-- Un ou plusieurs messages d'une même conversation
create or replace function public.trash_messages(p_message_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[] := array(select distinct x from unnest(coalesce(p_message_ids, '{}')) x where x is not null);
  v_found int;
  v_others int;
  v_other uuid;
  v_trash uuid;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  if cardinality(v_ids) = 0 then
    raise exception 'Aucun message choisi';
  end if;
  if cardinality(v_ids) > 500 then
    raise exception 'Trop de messages à la fois (500 au maximum)';
  end if;

  select count(*), count(distinct x.other_id) into v_found, v_others
  from (
    select case when m.sender_id = auth.uid() then m.recipient_id else m.sender_id end as other_id
    from public.messages m
    where m.id = any (v_ids)
      and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
      and not exists (select 1 from public.hidden_messages h
                      where h.user_id = auth.uid() and h.message_id = m.id)
  ) x;
  if v_found <> cardinality(v_ids) then
    raise exception 'Message introuvable ou déjà supprimé';
  end if;
  if v_others <> 1 then
    raise exception 'Choisissez des messages d''une seule conversation';
  end if;

  select case when m.sender_id = auth.uid() then m.recipient_id else m.sender_id end into v_other
  from public.messages m where m.id = v_ids[1];

  insert into public.trash (user_id, kind, other_id)
    values (auth.uid(), 'message', v_other)
    returning id into v_trash;
  insert into public.hidden_messages (user_id, message_id, trash_id)
    select auth.uid(), x, v_trash from unnest(v_ids) x;
  return v_trash;
end;
$$;

-- Toute une conversation (les nouveaux messages reçus ensuite réapparaissent)
create or replace function public.trash_conversation(p_contact text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_other uuid;
  v_trash uuid;
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  v_other := private.profile_id_for(p_contact);
  if v_other is null then
    raise exception 'Cette personne n''a pas encore de compte Luna';
  end if;

  insert into public.trash (user_id, kind, other_id)
    values (auth.uid(), 'conversation', v_other)
    returning id into v_trash;
  insert into public.hidden_messages (user_id, message_id, trash_id)
    select auth.uid(), m.id, v_trash
    from public.messages m
    where ((m.sender_id = auth.uid() and m.recipient_id = v_other)
        or (m.sender_id = v_other and m.recipient_id = auth.uid()))
      and not exists (select 1 from public.hidden_messages h
                      where h.user_id = auth.uid() and h.message_id = m.id);
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'Cette conversation est déjà vide';
  end if;
  return v_trash;
end;
$$;

-- Un ou plusieurs appels de l'historique
create or replace function public.trash_calls(p_call_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[] := array(select distinct x from unnest(coalesce(p_call_ids, '{}')) x where x is not null);
  v_found int;
  v_busy int;
  v_others int;
  v_other uuid;
  v_trash uuid;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  if cardinality(v_ids) = 0 then
    raise exception 'Aucun appel choisi';
  end if;
  if cardinality(v_ids) > 500 then
    raise exception 'Trop d''appels à la fois (500 au maximum)';
  end if;

  select count(*),
         count(*) filter (where private.call_in_progress(c.status, c.created_at)),
         count(distinct case when c.caller_id = auth.uid() then c.callee_id else c.caller_id end)
    into v_found, v_busy, v_others
  from public.calls c
  where c.id = any (v_ids)
    and (c.caller_id = auth.uid() or c.callee_id = auth.uid())
    and not exists (select 1 from public.hidden_calls h where h.user_id = auth.uid() and h.call_id = c.id);
  if v_found <> cardinality(v_ids) then
    raise exception 'Appel introuvable ou déjà supprimé';
  end if;
  if v_busy > 0 then
    raise exception 'Impossible de supprimer un appel en cours';
  end if;

  if v_others = 1 then
    select case when c.caller_id = auth.uid() then c.callee_id else c.caller_id end into v_other
    from public.calls c where c.id = v_ids[1];
  end if;

  insert into public.trash (user_id, kind, other_id)
    values (auth.uid(), 'call', v_other)
    returning id into v_trash;
  insert into public.hidden_calls (user_id, call_id, trash_id)
    select auth.uid(), x, v_trash from unnest(v_ids) x;
  return v_trash;
end;
$$;

-- Tout l'historique des appels (sauf un appel en cours)
create or replace function public.trash_all_calls()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trash uuid;
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;

  insert into public.trash (user_id, kind) values (auth.uid(), 'calls') returning id into v_trash;
  insert into public.hidden_calls (user_id, call_id, trash_id)
    select auth.uid(), c.id, v_trash
    from public.calls c
    where (c.caller_id = auth.uid() or c.callee_id = auth.uid())
      and not private.call_in_progress(c.status, c.created_at)
      and not exists (select 1 from public.hidden_calls h where h.user_id = auth.uid() and h.call_id = c.id);
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'L''historique des appels est déjà vide';
  end if;
  return v_trash;
end;
$$;

-- Supprimer pour tous : seulement ses propres messages. Définitif.
create or replace function public.delete_message_for_all(p_message_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  update public.messages
    set body = null, deleted_at = now()
    where id = p_message_id and sender_id = auth.uid() and deleted_at is null;
  if not found then
    raise exception 'Vous pouvez supprimer pour tous seulement vos propres messages';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Corbeille : voir, restaurer, supprimer définitivement
-- ---------------------------------------------------------------------------

create or replace function public.my_trash()
returns table (
  id uuid,
  kind text,
  contact text,
  item_count int,
  preview text,
  deleted_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  perform private.trash_cleanup(auth.uid());

  return query
    select t.id, t.kind, p.contact, x.n, x.preview, t.deleted_at, t.deleted_at + interval '30 days'
    from public.trash t
    left join public.profiles p on p.id = t.other_id
    cross join lateral (
      select count(*)::int as n,
             (array_agg(coalesce(m.body, 'Message supprimé') order by m.created_at desc))[1] as preview
      from public.hidden_messages h
      join public.messages m on m.id = h.message_id
      where h.trash_id = t.id
      union all
      select count(*)::int,
             (array_agg(case c.kind when 'video' then 'Appel vidéo' else 'Appel audio' end
                        order by c.created_at desc))[1]
      from public.hidden_calls h
      join public.calls c on c.id = h.call_id
      where h.trash_id = t.id
    ) x
    where t.user_id = auth.uid() and x.n > 0
    order by t.deleted_at desc;
end;
$$;

create or replace function public.restore_trash(p_trash_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  if not exists (select 1 from public.trash t
                 where t.id = p_trash_id and t.user_id = auth.uid()
                   and t.deleted_at >= now() - interval '30 days') then
    raise exception 'Élément introuvable dans la corbeille';
  end if;
  delete from public.hidden_messages where trash_id = p_trash_id;
  delete from public.hidden_calls where trash_id = p_trash_id;
  delete from public.trash where id = p_trash_id;
end;
$$;

create or replace function public.purge_trash(p_trash_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  delete from public.trash where id = p_trash_id and user_id = auth.uid();
  if not found then
    raise exception 'Élément introuvable dans la corbeille';
  end if;
  perform private.trash_cleanup(auth.uid());
end;
$$;

-- Vide toute la corbeille ; renvoie le nombre d'entrées supprimées
create or replace function public.empty_trash()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  delete from public.trash where user_id = auth.uid();
  get diagnostics v_count = row_count;
  perform private.trash_cleanup(auth.uid());
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Les listes ignorent ce qui est supprimé
-- ---------------------------------------------------------------------------

-- last_body est vide (null) si le dernier message a été supprimé pour tous
create or replace function public.my_conversations()
returns table (
  contact text,
  last_body text,
  last_at timestamptz,
  last_from_me boolean,
  unread int
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select m.*,
           case when m.sender_id = auth.uid() then m.recipient_id else m.sender_id end as other_id
    from public.messages m
    where (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
      and not exists (select 1 from public.hidden_messages h
                      where h.user_id = auth.uid() and h.message_id = m.id)
  ),
  last_msg as (
    select distinct on (other_id) other_id, body, created_at, sender_id = auth.uid() as from_me
    from mine
    order by other_id, created_at desc
  )
  select p.contact, l.body, l.created_at, l.from_me,
         (select count(*)::int from mine u
          where u.other_id = l.other_id and u.recipient_id = auth.uid() and u.read_at is null)
  from last_msg l
  join public.profiles p on p.id = l.other_id
  order by l.created_at desc;
$$;

-- Nouvelle colonne « deleted » : le type de retour change, il faut recréer la fonction
drop function public.conversation_messages(text, int);
create function public.conversation_messages(p_contact text, p_limit int default 100)
returns table (
  id uuid,
  from_me boolean,
  body text,
  created_at timestamptz,
  read_at timestamptz,
  deleted boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_other uuid;
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  v_other := private.profile_id_for(p_contact);
  if v_other is null then
    raise exception 'Cette personne n''a pas encore de compte Luna';
  end if;

  update public.messages m
    set read_at = now()
    where m.sender_id = v_other and m.recipient_id = auth.uid() and m.read_at is null;

  return query
    select x.id, x.from_me, x.body, x.created_at, x.read_at, x.deleted
    from (
      select m.id, m.sender_id = auth.uid() as from_me, m.body, m.created_at, m.read_at,
             m.deleted_at is not null as deleted
      from public.messages m
      where ((m.sender_id = auth.uid() and m.recipient_id = v_other)
          or (m.sender_id = v_other and m.recipient_id = auth.uid()))
        and not exists (select 1 from public.hidden_messages h
                        where h.user_id = auth.uid() and h.message_id = m.id)
      order by m.created_at desc
      limit least(greatest(p_limit, 1), 500)
    ) x
    order by x.created_at;
end;
$$;

create or replace function public.my_calls(p_limit int default 30)
returns table (
  id uuid,
  contact text,
  kind text,
  outgoing boolean,
  status text,
  created_at timestamptz,
  duration_seconds int
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, p.contact, c.kind, c.caller_id = auth.uid(),
         case
           when c.status = 'ringing' and private.call_ring_expired(c.created_at) then 'missed'
           when c.status = 'cancelled' and c.callee_id = auth.uid() then 'missed'
           else c.status
         end,
         c.created_at,
         case when c.answered_at is not null
              then extract(epoch from coalesce(c.ended_at, now()) - c.answered_at)::int end
  from public.calls c
  join public.profiles p on p.id = case when c.caller_id = auth.uid() then c.callee_id else c.caller_id end
  where (c.caller_id = auth.uid() or c.callee_id = auth.uid())
    and not exists (select 1 from public.hidden_calls h where h.user_id = auth.uid() and h.call_id = c.id)
  order by c.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- Nettoyage quotidien à 3 h UTC, si pg_cron est disponible
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('luna-corbeille', '0 3 * * *', 'select private.trash_cleanup()');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Droits d'exécution
-- ---------------------------------------------------------------------------

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function
  public.trash_messages(uuid[]), public.trash_conversation(text), public.trash_calls(uuid[]),
  public.trash_all_calls(), public.delete_message_for_all(uuid), public.my_trash(),
  public.restore_trash(uuid), public.purge_trash(uuid), public.empty_trash(),
  public.conversation_messages(text, int)
  from public, anon;
grant execute on function
  public.trash_messages(uuid[]), public.trash_conversation(text), public.trash_calls(uuid[]),
  public.trash_all_calls(), public.delete_message_for_all(uuid), public.my_trash(),
  public.restore_trash(uuid), public.purge_trash(uuid), public.empty_trash(),
  public.conversation_messages(text, int)
  to authenticated;
