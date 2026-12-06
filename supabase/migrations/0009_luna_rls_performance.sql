-- ===========================================================================
-- Performance des règles de lecture (RLS)
--
-- Les règles appelaient auth.uid() une fois par ligne lue. Écrit
-- « (select auth.uid()) », l'identifiant est calculé une seule fois par
-- requête. Les règles gardent exactement le même sens : chacun ne lit
-- toujours que ses propres données.
-- Recommandation Supabase : lint 0003_auth_rls_initplan.
-- ===========================================================================

alter policy "Lire son profil" on public.profiles
  using (id = (select auth.uid()));

alter policy "Lire son portefeuille" on public.wallets
  using (user_id = (select auth.uid()));

alter policy "Lire ses transactions" on public.transactions
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

alter policy "Lire ses demandes KYC" on public.kyc_submissions
  using (user_id = (select auth.uid()));

alter policy "Lire ses messages" on public.messages
  using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);

alter policy "Lire ses paiements Mobile Money" on public.mobile_money_payments
  using ((select auth.uid()) = user_id);

alter policy "Lire son épargne" on public.savings
  using ((select auth.uid()) = user_id);

alter policy "Lire ses mouvements d'épargne" on public.savings_movements
  using ((select auth.uid()) = user_id);

alter policy "Voir ses appels" on public.calls
  using ((select auth.uid()) = caller_id or (select auth.uid()) = callee_id);

alter policy "Voir les signaux de ses appels" on public.call_signals
  using (exists (
    select 1 from public.calls c
    where c.id = call_signals.call_id
      and ((select auth.uid()) = c.caller_id or (select auth.uid()) = c.callee_id)
  ));

alter policy "Voir ses abonnements" on public.push_subscriptions
  using ((select auth.uid()) = user_id);

alter policy "Voir ses réglages de notification" on public.notification_settings
  using ((select auth.uid()) = user_id);
