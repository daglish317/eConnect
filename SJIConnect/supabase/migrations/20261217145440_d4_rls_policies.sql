-- Retourne l'id public.utilisateur de l'utilisateur authentifié.
create or replace function public.current_utilisateur_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.id
  from public.utilisateur u
  where u.auth_user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.current_utilisateur_id() from public;
grant execute on function public.current_utilisateur_id() to authenticated;

-- Retourne l'id public.etudiant de l'utilisateur authentifié (null si non étudiant).
create or replace function public.current_etudiant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.id
  from public.etudiant e
  where e.utilisateur_id = public.current_utilisateur_id()
  limit 1;
$$;

revoke all on function public.current_etudiant_id() from public;
grant execute on function public.current_etudiant_id() to authenticated;

-- Lecture : étudiant voit les publications ACTIVE de son semestre via ses notes,
-- ou tout utilisateur avec rôle COORDONNATEUR/ADMINISTRATEUR.
drop policy if exists publication_select on public.publication;
create policy publication_select
  on public.publication
  for select
  to authenticated
  using (
    public.current_user_role() in ('COORDONNATEUR','ADMINISTRATEUR')
    or (
      statut = 'ACTIVE'
      and exists (
        select 1
        from public.note n
        join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
        where n.etudiant_id = public.current_etudiant_id()
          and pm.semestre_id = publication.semestre_id
          and n.statut = 'VALIDEE'
      )
    )
  );

-- Insertion : COORDONNATEUR / ADMINISTRATEUR uniquement.
drop policy if exists publication_insert on public.publication;
create policy publication_insert
  on public.publication
  for insert
  to authenticated
  with check (
    public.current_user_role() in ('COORDONNATEUR','ADMINISTRATEUR')
  );

-- Mise à jour : COORDONNATEUR / ADMINISTRATEUR uniquement.
drop policy if exists publication_update on public.publication;
create policy publication_update
  on public.publication
  for update
  to authenticated
  using (
    public.current_user_role() in ('COORDONNATEUR','ADMINISTRATEUR')
  )
  with check (
    public.current_user_role() in ('COORDONNATEUR','ADMINISTRATEUR')
  );

-- Suppression : interdite (soft delete via statut='RETIREE').
drop policy if exists publication_delete on public.publication;
create policy publication_delete
  on public.publication
  for delete
  to authenticated
  using (false);

-- Lecture : le destinataire uniquement.
drop policy if exists notification_select on public.notification;
create policy notification_select
  on public.notification
  for select
  to authenticated
  using (destinataire_id = public.current_utilisateur_id());

-- Mise à jour : le destinataire peut marquer comme lue (est_lue, date_lecture).
-- On limite les colonnes modifiables via un trigger (bloc 7).
drop policy if exists notification_update on public.notification;
create policy notification_update
  on public.notification
  for update
  to authenticated
  using (destinataire_id = public.current_utilisateur_id())
  with check (destinataire_id = public.current_utilisateur_id());

-- Insertion : service_role ou trigger SECURITY DEFINER uniquement (pas authenticated).
drop policy if exists notification_insert on public.notification;
create policy notification_insert
  on public.notification
  for insert
  to authenticated
  with check (false);

-- Suppression : interdite.
drop policy if exists notification_delete on public.notification;
create policy notification_delete
  on public.notification
  for delete
  to authenticated
  using (false);

-- Lecture : ADMINISTRATEUR uniquement.
drop policy if exists envoi_notification_select on public.envoi_notification;
create policy envoi_notification_select
  on public.envoi_notification
  for select
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR');

-- Insert / update / delete : service_role uniquement (pas authenticated).
drop policy if exists envoi_notification_insert on public.envoi_notification;
create policy envoi_notification_insert
  on public.envoi_notification
  for insert
  to authenticated
  with check (false);

drop policy if exists envoi_notification_update on public.envoi_notification;
create policy envoi_notification_update
  on public.envoi_notification
  for update
  to authenticated
  using (false);

drop policy if exists envoi_notification_delete on public.envoi_notification;
create policy envoi_notification_delete
  on public.envoi_notification
  for delete
  to authenticated
  using (false);

-- Lecture : ADMINISTRATEUR uniquement.
drop policy if exists journal_audit_select on public.journal_audit;
create policy journal_audit_select
  on public.journal_audit
  for select
  to authenticated
  using (public.current_user_role() = 'ADMINISTRATEUR');

-- Insert / update / delete : service_role uniquement (append-only).
drop policy if exists journal_audit_insert on public.journal_audit;
create policy journal_audit_insert
  on public.journal_audit
  for insert
  to authenticated
  with check (false);

drop policy if exists journal_audit_update on public.journal_audit;
create policy journal_audit_update
  on public.journal_audit
  for update
  to authenticated
  using (false);

drop policy if exists journal_audit_delete on public.journal_audit;
create policy journal_audit_delete
  on public.journal_audit
  for delete
  to authenticated
  using (false);

create or replace function public.guard_notification_update()
returns trigger
language plpgsql
as $$
begin
  -- Le destinataire ne peut modifier que est_lue et date_lecture.
  if new.destinataire_id <> old.destinataire_id
     or new.type <> old.type
     or new.contenu <> old.contenu
     or new.publication_id is distinct from old.publication_id
     or new.date_creation <> old.date_creation
     or new.date_envoi is distinct from old.date_envoi
     or new.statut_envoi <> old.statut_envoi
  then
    raise exception 'Modification interdite sur notification (seuls est_lue et date_lecture sont modifiables par le destinataire)';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notification_guard_update on public.notification;
create trigger trg_notification_guard_update
  before update on public.notification
  for each row
  when (current_setting('request.jwt.claim.role', true) = 'authenticated')
  execute function public.guard_notification_update();