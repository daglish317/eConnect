-- Les policies temporaires D4 sur utilisateur/etudiant deviennent définitives en D1.
drop policy if exists utilisateur_select_self on public.utilisateur;
drop policy if exists etudiant_select_self on public.etudiant;

-- SELECT : self + COORDONNATEUR/ADMINISTRATEUR.
drop policy if exists utilisateur_select on public.utilisateur;
create policy utilisateur_select
  on public.utilisateur
  for select
  to authenticated
  using (
    auth_user_id = auth.uid()
    or public.current_user_role() in ('COORDONNATEUR','ADMINISTRATEUR')
  );

-- INSERT : ADMINISTRATEUR uniquement.
drop policy if exists utilisateur_insert on public.utilisateur;
create policy utilisateur_insert
  on public.utilisateur
  for insert
  to authenticated
  with check (public.current_user_role() = 'ADMINISTRATEUR');

-- UPDATE : ADMINISTRATEUR uniquement.
drop policy if exists utilisateur_update on public.utilisateur;
create policy utilisateur_update
  on public.utilisateur
  for update
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR')
  with check (public.current_user_role() = 'ADMINISTRATEUR');

-- DELETE : ADMINISTRATEUR uniquement.
drop policy if exists utilisateur_delete on public.utilisateur;
create policy utilisateur_delete
  on public.utilisateur
  for delete
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR');

-- SELECT : self + COORDONNATEUR/ADMINISTRATEUR.
drop policy if exists etudiant_select on public.etudiant;
create policy etudiant_select
  on public.etudiant
  for select
  to authenticated
  using (
    utilisateur_id = public.current_utilisateur_id()
    or public.current_user_role() in ('COORDONNATEUR','ADMINISTRATEUR')
  );

-- INSERT : ADMINISTRATEUR uniquement.
drop policy if exists etudiant_insert on public.etudiant;
create policy etudiant_insert
  on public.etudiant
  for insert
  to authenticated
  with check (public.current_user_role() = 'ADMINISTRATEUR');

-- UPDATE : ADMINISTRATEUR uniquement.
drop policy if exists etudiant_update on public.etudiant;
create policy etudiant_update
  on public.etudiant
  for update
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR')
  with check (public.current_user_role() = 'ADMINISTRATEUR');

-- DELETE : ADMINISTRATEUR uniquement.
drop policy if exists etudiant_delete on public.etudiant;
create policy etudiant_delete
  on public.etudiant
  for delete
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR');

-- SELECT : tous les authentifiés (lecture seule, pour connaître le domaine
-- institutionnel et la politique hors ligne).
drop policy if exists configuration_systeme_select on public.configuration_systeme;
create policy configuration_systeme_select
  on public.configuration_systeme
  for select
  to authenticated
  using (true);

-- INSERT : ADMINISTRATEUR uniquement (mais la contrainte singleton
-- empêche une 2e ligne ; l'insertion initiale se fait par migration).
drop policy if exists configuration_systeme_insert on public.configuration_systeme;
create policy configuration_systeme_insert
  on public.configuration_systeme
  for insert
  to authenticated
  with check (public.current_user_role() = 'ADMINISTRATEUR');

-- UPDATE : ADMINISTRATEUR uniquement.
drop policy if exists configuration_systeme_update on public.configuration_systeme;
create policy configuration_systeme_update
  on public.configuration_systeme
  for update
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR')
  with check (public.current_user_role() = 'ADMINISTRATEUR');

-- DELETE : interdit (configuration singleton, jamais supprimée).
drop policy if exists configuration_systeme_delete on public.configuration_systeme;
create policy configuration_systeme_delete
  on public.configuration_systeme
  for delete
  to authenticated
  using (false);

-- SELECT : le propriétaire uniquement.
drop policy if exists jeton_appareil_select on public.jeton_appareil;
create policy jeton_appareil_select
  on public.jeton_appareil
  for select
  to authenticated
  using (utilisateur_id = public.current_utilisateur_id());

-- INSERT : le propriétaire uniquement (et utilisateur_id doit être le sien).
drop policy if exists jeton_appareil_insert on public.jeton_appareil;
create policy jeton_appareil_insert
  on public.jeton_appareil
  for insert
  to authenticated
  with check (utilisateur_id = public.current_utilisateur_id());

-- UPDATE : le propriétaire uniquement.
drop policy if exists jeton_appareil_update on public.jeton_appareil;
create policy jeton_appareil_update
  on public.jeton_appareil
  for update
  to authenticated
  using (utilisateur_id = public.current_utilisateur_id())
  with check (utilisateur_id = public.current_utilisateur_id());

-- DELETE : le propriétaire uniquement.
drop policy if exists jeton_appareil_delete on public.jeton_appareil;
create policy jeton_appareil_delete
  on public.jeton_appareil
  for delete
  to authenticated
  using (utilisateur_id = public.current_utilisateur_id());