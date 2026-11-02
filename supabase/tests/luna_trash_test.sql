\set ON_ERROR_STOP 1
-- Tests : corbeille, suppression des messages et des appels
reset role;
insert into auth.users (id, email) values
  ('d8111111-1111-1111-1111-111111111111', 'ines.corbeille@test.cg'),
  ('d8222222-2222-2222-2222-222222222222', 'jean.corbeille@test.cg'),
  ('d8333333-3333-3333-3333-333333333333', 'kevin.corbeille@test.cg');
create function pg_temp.check8(cond boolean, label text) returns void language plpgsql as
$$ begin if cond then raise notice 'PASS %', label; else raise exception 'FAIL %', label; end if; end $$;
create function pg_temp.fails8(sql text, expected text, label text) returns void language plpgsql as
$$ begin execute sql; raise exception 'FAIL % (aucune erreur)', label;
   exception when others then
     if sqlerrm like 'FAIL%' then raise; end if;
     if sqlerrm ilike '%' || expected || '%' then raise notice 'PASS % -> %', label, sqlerrm;
     else raise exception 'FAIL % : erreur inattendue %', label, sqlerrm; end if; end $$;
grant execute on all functions in schema pg_temp to authenticated;
create temp table ids (name text primary key, id uuid);
grant select, insert on ids to authenticated;

-- ===== Messages entre Inès et Jean =====
set role authenticated; set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
insert into ids select 'm1', (send_message('jean.corbeille@test.cg', 'Bonjour Jean')->>'id')::uuid;
insert into ids select 'm2', (send_message('jean.corbeille@test.cg', 'Mon code secret 1234')->>'id')::uuid;
insert into ids select 'm3', (send_message('jean.corbeille@test.cg', 'À demain')->>'id')::uuid;
set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
insert into ids select 'm4', (send_message('ines.corbeille@test.cg', 'Salut Inès')->>'id')::uuid;
set request.jwt.claim.sub = 'd8333333-3333-3333-3333-333333333333';
insert into ids select 'm5', (send_message('ines.corbeille@test.cg', 'Message de Kevin')->>'id')::uuid;

-- Supprimer pour moi
set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
insert into ids select 't1', trash_messages(array[(select id from ids where name = 'm1')]);
select pg_temp.check8((select count(*) from conversation_messages('jean.corbeille@test.cg')) = 3, 'message supprimé pour moi : disparaît de ma conversation');
select pg_temp.check8((select count(*) from my_trash()) = 1 and (select preview from my_trash()) = 'Bonjour Jean', 'message dans la corbeille');
select pg_temp.check8((select expires_at - deleted_at from my_trash()) = interval '30 days', 'corbeille : 30 jours');
set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
select pg_temp.check8((select count(*) from conversation_messages('ines.corbeille@test.cg')) = 4, 'le correspondant garde le message');
select pg_temp.fails8($$select restore_trash((select id from ids where name = 't1'))$$, 'introuvable', 'impossible de restaurer la corbeille d''un autre');
select pg_temp.fails8($$select purge_trash((select id from ids where name = 't1'))$$, 'introuvable', 'impossible de vider la corbeille d''un autre');
select pg_temp.check8((select count(*) from my_trash()) = 0, 'on ne voit pas la corbeille des autres');
select pg_temp.fails8($$select trash_messages(array[(select id from ids where name = 'm5')])$$, 'introuvable', 'impossible de supprimer le message d''une autre conversation');
select pg_temp.fails8($$select * from trash$$, 'permission denied', 'table corbeille non lisible directement');
select pg_temp.fails8($$select * from hidden_messages$$, 'permission denied', 'messages masqués non lisibles directement');

-- Restaurer
set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select pg_temp.fails8($$select trash_messages(array[(select id from ids where name = 'm1')])$$, 'déjà supprimé', 'message déjà dans la corbeille');
select restore_trash((select id from ids where name = 't1'));
select pg_temp.check8((select count(*) from conversation_messages('jean.corbeille@test.cg')) = 4 and (select count(*) from my_trash()) = 0, 'message restauré');
select pg_temp.fails8($$select trash_messages(array[(select id from ids where name = 'm1'), (select id from ids where name = 'm5')])$$, 'une seule conversation', 'messages de deux conversations refusés');

-- Supprimer pour tous
select pg_temp.fails8($$select delete_message_for_all((select id from ids where name = 'm4'))$$, 'propres messages', 'supprimer pour tous : pas les messages des autres');
select delete_message_for_all((select id from ids where name = 'm2'));
select pg_temp.check8((select body is null and deleted from conversation_messages('jean.corbeille@test.cg') where id = (select id from ids where name = 'm2')), 'supprimé pour tous : texte effacé chez moi');
reset role;
select pg_temp.check8((select body is null from messages where id = (select id from ids where name = 'm2')), 'supprimé pour tous : texte effacé du serveur');
set role authenticated; set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
select pg_temp.check8((select body is null and deleted from conversation_messages('ines.corbeille@test.cg') where id = (select id from ids where name = 'm2')), 'supprimé pour tous : texte effacé chez le correspondant');
set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select pg_temp.fails8($$select delete_message_for_all((select id from ids where name = 'm2'))$$, 'propres messages', 'pas deux fois');

-- Conversation entière
insert into ids select 't2', trash_conversation('jean.corbeille@test.cg');
select pg_temp.check8((select count(*) from my_conversations() where contact = 'jean.corbeille@test.cg') = 0, 'conversation supprimée de la liste');
select pg_temp.check8((select item_count from my_trash() where id = (select id from ids where name = 't2')) = 4, 'conversation entière dans la corbeille');
select pg_temp.check8((select preview from my_trash() where id = (select id from ids where name = 't2')) = 'Salut Inès', 'aperçu : dernier message');
select pg_temp.fails8($$select trash_conversation('jean.corbeille@test.cg')$$, 'déjà vide', 'conversation déjà vide');
select pg_temp.check8((select count(*) from my_conversations() where contact = 'kevin.corbeille@test.cg') = 1, 'les autres conversations restent');
set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
insert into ids select 'm6', (send_message('ines.corbeille@test.cg', 'Tu es là ?')->>'id')::uuid;
set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select pg_temp.check8((select count(*) from conversation_messages('jean.corbeille@test.cg')) = 1, 'un nouveau message reçu réapparaît seul');

-- Suppression définitive : effacé du serveur seulement quand les deux ont supprimé
select purge_trash((select id from ids where name = 't2'));
select pg_temp.check8((select count(*) from my_trash()) = 0, 'supprimé définitivement : plus dans la corbeille');
select pg_temp.fails8($$select restore_trash((select id from ids where name = 't2'))$$, 'introuvable', 'plus restaurable après suppression définitive');
select pg_temp.check8((select count(*) from conversation_messages('jean.corbeille@test.cg')) = 1, 'les messages supprimés définitivement ne reviennent pas');
reset role;
select pg_temp.check8((select count(*) from messages where sender_id in ('d8111111-1111-1111-1111-111111111111', 'd8222222-2222-2222-2222-222222222222') and recipient_id in ('d8111111-1111-1111-1111-111111111111', 'd8222222-2222-2222-2222-222222222222')) = 5, 'serveur : messages gardés tant que Jean ne les a pas supprimés');
set role authenticated; set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
select trash_conversation('ines.corbeille@test.cg');
select pg_temp.check8(empty_trash() = 1, 'Jean vide sa corbeille');
reset role;
select pg_temp.check8((select count(*) from messages where sender_id in ('d8111111-1111-1111-1111-111111111111', 'd8222222-2222-2222-2222-222222222222') and recipient_id in ('d8111111-1111-1111-1111-111111111111', 'd8222222-2222-2222-2222-222222222222')) = 1, 'serveur : effacés quand les deux ont supprimé définitivement (reste le message que seul Jean a supprimé)');

-- Expiration après 30 jours
set role authenticated; set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
insert into ids select 't3', trash_conversation('kevin.corbeille@test.cg');
reset role;
update trash set deleted_at = now() - interval '31 days' where id = (select id from ids where name = 't3');
set role authenticated; set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select pg_temp.check8((select count(*) from my_trash()) = 0, 'après 30 jours : retiré de la corbeille');
select pg_temp.fails8($$select restore_trash((select id from ids where name = 't3'))$$, 'introuvable', 'après 30 jours : plus restaurable');
select pg_temp.check8((select count(*) from my_conversations() where contact = 'kevin.corbeille@test.cg') = 0, 'après 30 jours : toujours masqué');

-- ===== Appels =====
reset role;
insert into calls (id, caller_id, callee_id, kind, status, created_at, answered_at, ended_at) values
  ('a0000000-0000-0000-0000-000000000001', 'd8111111-1111-1111-1111-111111111111', 'd8222222-2222-2222-2222-222222222222', 'audio', 'ended', now() - interval '1 hour', now() - interval '1 hour', now() - interval '50 minutes'),
  ('a0000000-0000-0000-0000-000000000002', 'd8222222-2222-2222-2222-222222222222', 'd8111111-1111-1111-1111-111111111111', 'video', 'declined', now() - interval '30 minutes', null, now() - interval '30 minutes'),
  ('a0000000-0000-0000-0000-000000000003', 'd8333333-3333-3333-3333-333333333333', 'd8111111-1111-1111-1111-111111111111', 'audio', 'accepted', now(), now(), null);
set role authenticated; set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select pg_temp.check8((select count(*) from my_calls()) = 3, '3 appels dans l''historique');
insert into ids select 'tc1', trash_calls(array['a0000000-0000-0000-0000-000000000001'::uuid]);
select pg_temp.check8((select count(*) from my_calls()) = 2, 'appel supprimé de l''historique');
select pg_temp.check8((select preview from my_trash() where kind = 'call') = 'Appel audio' and (select contact from my_trash() where kind = 'call') = 'jean.corbeille@test.cg', 'appel dans la corbeille');
select pg_temp.fails8($$select trash_calls(array['a0000000-0000-0000-0000-000000000003'::uuid])$$, 'en cours', 'appel en cours non supprimable');
set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
select pg_temp.check8((select count(*) from my_calls()) = 2, 'le correspondant garde l''appel');
set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select restore_trash((select id from ids where name = 'tc1'));
select pg_temp.check8((select count(*) from my_calls()) = 3, 'appel restauré');
select trash_all_calls();
select pg_temp.check8((select count(*) from my_calls()) = 1, 'historique effacé sauf l''appel en cours');
select pg_temp.check8((select item_count from my_trash() where kind = 'calls') = 2, 'historique entier dans la corbeille');
select pg_temp.fails8($$select trash_all_calls()$$, 'déjà vide', 'historique déjà vide');
select empty_trash();
set request.jwt.claim.sub = 'd8222222-2222-2222-2222-222222222222';
select trash_all_calls(); select empty_trash();
reset role;
select pg_temp.check8((select count(*) from calls where id in ('a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000002')) = 0, 'appels effacés du serveur quand les deux ont supprimé définitivement');

-- Nettoyage quotidien réservé au serveur ; visiteurs refusés
set role authenticated; set request.jwt.claim.sub = 'd8111111-1111-1111-1111-111111111111';
select pg_temp.fails8($$select private.trash_cleanup()$$, 'permission denied', 'nettoyage réservé au serveur');
reset role; set role anon; set request.jwt.claim.sub = '';
select pg_temp.fails8($$select my_trash()$$, 'permission denied', 'visiteur sans corbeille');
select pg_temp.fails8($$select empty_trash()$$, 'permission denied', 'visiteur ne peut rien vider');
reset role;
