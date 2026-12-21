-- D4 — Mécanisme central de journalisation + durcissement des privilèges.
-- Corrige les écarts constatés dans les livraisons D1/D4 :
--   * RG-17 : aucune adresse IP dans le journal  -> colonne adresse_ip supprimée.
--   * RG-12 : journal non modifiable             -> triggers bloquant UPDATE/DELETE/TRUNCATE.
--   * Mécanisme central absent                   -> log_audit() + journaliser_evenement().
--   * Fonctions SECURITY DEFINER appelables par `anon` (grants par défaut Supabase).

-- 1) RG-17
drop index if exists public.idx_journal_audit_adresse_ip;
alter table public.journal_audit drop column if exists adresse_ip;

-- 2) Mécanisme central (appelé par D1, D2, D3 et D4)
create or replace function public.log_audit(
  p_type_action public.type_action_audit,
  p_cible_type text default null,
  p_cible_id uuid default null,
  p_ancienne_valeur text default null,
  p_nouvelle_valeur text default null,
  p_niveau public.niveau_audit default 'INFO',
  p_acteur_id uuid default public.current_utilisateur_id()
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.journal_audit
    (acteur_id, type_action, cible_type, cible_id, ancienne_valeur, nouvelle_valeur, niveau)
  values
    (p_acteur_id, p_type_action, p_cible_type, p_cible_id, p_ancienne_valeur, p_nouvelle_valeur, p_niveau)
  returning id into v_id;
  return v_id;
end;
$$;
-- Interne : non appelable depuis l'application (évite la falsification du journal).
revoke all on function public.log_audit(public.type_action_audit, text, uuid, text, text, public.niveau_audit, uuid) from public, anon, authenticated;
grant execute on function public.log_audit(public.type_action_audit, text, uuid, text, text, public.niveau_audit, uuid) to service_role;

-- Événements de session / sécurité que l'application peut déclarer elle-même.
create or replace function public.journaliser_evenement(
  p_type_action public.type_action_audit,
  p_cible_type text default null,
  p_cible_id uuid default null,
  p_nouvelle_valeur text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.role_utilisateur := public.current_user_role();
begin
  if v_role is null then
    raise exception 'Accès refusé : compte inexistant ou désactivé' using errcode = '42501';
  end if;
  if p_type_action in ('CONNEXION', 'DECONNEXION', 'CHANGEMENT_MOT_DE_PASSE') then
    perform public.log_audit(p_type_action, 'utilisateur', public.current_utilisateur_id(), null, p_nouvelle_valeur);
  elsif p_type_action in ('REINITIALISATION_MOT_DE_PASSE', 'IMPORT_COMPTES') and v_role = 'ADMINISTRATEUR' then
    perform public.log_audit(p_type_action, p_cible_type, p_cible_id, null, p_nouvelle_valeur);
  else
    raise exception 'Type d''action non journalisable depuis l''application : %', p_type_action
      using errcode = '42501';
  end if;
end;
$$;
revoke all on function public.journaliser_evenement(public.type_action_audit, text, uuid, text) from public, anon;
grant execute on function public.journaliser_evenement(public.type_action_audit, text, uuid, text) to authenticated;

-- 3) RG-12 : journal en ajout seul, pour tous les rôles applicatifs.
create or replace function public.journal_audit_immuable()
returns trigger
language plpgsql
as $$
begin
  raise exception 'journal_audit est en ajout seul (RG-12) : % interdit', tg_op using errcode = '42501';
end;
$$;
drop trigger if exists trg_journal_audit_immuable on public.journal_audit;
create trigger trg_journal_audit_immuable
  before update or delete on public.journal_audit
  for each row execute function public.journal_audit_immuable();
drop trigger if exists trg_journal_audit_immuable_truncate on public.journal_audit;
create trigger trg_journal_audit_immuable_truncate
  before truncate on public.journal_audit
  for each statement execute function public.journal_audit_immuable();

-- 4) Le coordonnateur consulte l'historique de son périmètre (UC-C-23/24/25).
--    Périmètre retenu (point « à arbitrer » du cahier) : actions d'import, de vérification,
--    de validation, de modification de notes et de publication.
drop policy if exists journal_audit_select_coordonnateur on public.journal_audit;
create policy journal_audit_select_coordonnateur
  on public.journal_audit
  for select
  to authenticated
  using (
    public.current_user_role() = 'COORDONNATEUR'
    and type_action in (
      'IMPORT_NOTES', 'LANCEMENT_VERIFICATION', 'VALIDATION_NOTES', 'MODIFICATION_NOTE',
      'PUBLICATION', 'RETRAIT_PUBLICATION', 'REPUBLICATION'
    )
  );

-- 5) Durcissement des privilèges (les GRANT de remote_schema donnent tout à anon/authenticated).
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke insert, update, delete on public.journal_audit from authenticated;
revoke insert, update, delete on public.envoi_notification from authenticated;

-- Fonctions : seules celles explicitement ouvertes restent appelables.
revoke execute on all functions in schema public from anon;
alter default privileges in schema public revoke execute on functions from anon;
-- Vérification du domaine avant connexion (UC-E-02) : information non sensible.
grant execute on function public.is_email_institutionnel(text) to anon;
