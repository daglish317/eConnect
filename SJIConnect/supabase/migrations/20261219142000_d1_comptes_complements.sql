-- D1 — Compléments « Comptes et accès » (écarts constatés par rapport au cahier v1.2)
--   * Diagramme : Utilisateur.lotCreationId absent                      -> colonne ajoutée.
--   * UC-E-20 / D1 « préférence de réception push » absente             -> colonne + RPC.
--   * RG-01 : un compte désactivé doit perdre immédiatement tout accès  -> fonctions current_* filtrées sur ACTIF.
--   * RG-05 : dernier administrateur actif non désactivable             -> trigger (absent).
--   * RG-06 : comptes administrateurs jamais importés                   -> trigger.
--   * UC-C-27 / UC-A-14 / UC-E-30 / RG-04 : changement de mot de passe  -> RPC de levée du drapeau.
--   * Jetons FCM : renouvellement / changement d'association           -> RPC.
--   * Journalisation des opérations sur les comptes                     -> trigger d'audit.

-- 1) Colonnes
alter table public.utilisateur
  add column if not exists lot_creation_id uuid references public.lot_import(id) on delete set null,
  add column if not exists preference_push boolean not null default true;

create index if not exists idx_utilisateur_role_statut on public.utilisateur (role, statut);
create index if not exists idx_utilisateur_lot_creation on public.utilisateur (lot_creation_id);

-- 2) RG-01 : un compte désactivé n'a plus aucun rôle effectif.
create or replace function public.current_user_role()
returns public.role_utilisateur
language sql stable security definer set search_path = public
as $$
  select u.role from public.utilisateur u
  where u.auth_user_id = auth.uid() and u.statut = 'ACTIF'
  limit 1;
$$;

create or replace function public.current_utilisateur_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select u.id from public.utilisateur u
  where u.auth_user_id = auth.uid() and u.statut = 'ACTIF'
  limit 1;
$$;

-- 3) Cohérence des comptes : RG-05, RG-06 et rôle/profil étudiant.
create or replace function public.check_utilisateur_regles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_autres_admins integer;
begin
  if tg_op = 'INSERT' then
    -- RG-06 : un compte administrateur n'est jamais créé par importation.
    if new.role = 'ADMINISTRATEUR' and new.lot_creation_id is not null then
      raise exception 'RG-06 : un compte administrateur ne peut pas être créé par importation';
    end if;
    return new;
  end if;

  -- Sérialise les modifications concurrentes de comptes administrateurs.
  perform pg_advisory_xact_lock(hashtext('sji_dernier_administrateur'));

  if tg_op = 'DELETE' then
    if old.role = 'ADMINISTRATEUR' and old.statut = 'ACTIF' then
      select count(*) into v_autres_admins from public.utilisateur
        where role = 'ADMINISTRATEUR' and statut = 'ACTIF' and id <> old.id;
      if v_autres_admins = 0 then
        raise exception 'RG-05 : le dernier administrateur actif ne peut pas être supprimé';
      end if;
    end if;
    return old;
  end if;

  -- UPDATE
  if old.role = 'ADMINISTRATEUR' and old.statut = 'ACTIF'
     and (new.role <> 'ADMINISTRATEUR' or new.statut <> 'ACTIF') then
    select count(*) into v_autres_admins from public.utilisateur
      where role = 'ADMINISTRATEUR' and statut = 'ACTIF' and id <> old.id;
    if v_autres_admins = 0 then
      raise exception 'RG-05 : le dernier administrateur actif ne peut pas être désactivé ni changer de rôle';
    end if;
  end if;
  if new.role <> old.role and exists (select 1 from public.etudiant e where e.utilisateur_id = old.id) then
    raise exception 'Le rôle d''un compte possédant un profil étudiant ne peut pas être modifié';
  end if;
  if new.role = 'ADMINISTRATEUR' and new.lot_creation_id is distinct from old.lot_creation_id
     and new.lot_creation_id is not null then
    raise exception 'RG-06 : un compte administrateur ne peut pas être rattaché à un import';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_utilisateur_regles_ins on public.utilisateur;
create trigger trg_utilisateur_regles_ins
  before insert on public.utilisateur
  for each row execute function public.check_utilisateur_regles();
drop trigger if exists trg_utilisateur_regles_upd on public.utilisateur;
create trigger trg_utilisateur_regles_upd
  before update or delete on public.utilisateur
  for each row execute function public.check_utilisateur_regles();

create or replace function public.check_etudiant_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.role_utilisateur;
begin
  select role into v_role from public.utilisateur where id = new.utilisateur_id;
  if v_role is distinct from 'ETUDIANT' then
    raise exception 'Un profil étudiant ne peut être associé qu''à un compte de rôle ETUDIANT';
  end if;
  new.matricule := upper(btrim(new.matricule));
  return new;
end;
$$;
drop trigger if exists trg_etudiant_role on public.etudiant;
create trigger trg_etudiant_role
  before insert or update of utilisateur_id, matricule on public.etudiant
  for each row execute function public.check_etudiant_role();

-- 4) Journalisation (appel du mécanisme central D4). Les actions exécutées par le
--    service_role (Edge Function sans acteur) sont journalisées par la fonction elle-même.
create or replace function public.audit_utilisateur()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_acteur uuid := public.current_utilisateur_id();
begin
  if v_acteur is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    perform public.log_audit('CREATION_COMPTE', 'utilisateur', new.id, null,
      jsonb_build_object('email', new.email, 'role', new.role)::text);
  elsif new.statut is distinct from old.statut then
    perform public.log_audit(
      case when new.statut = 'ACTIF' then 'ACTIVATION_COMPTE' else 'DESACTIVATION_COMPTE' end::public.type_action_audit,
      'utilisateur', new.id, old.statut::text, new.statut::text,
      case when new.statut = 'ACTIF' then 'INFO' else 'AVERTISSEMENT' end::public.niveau_audit);
  elsif new.nom is distinct from old.nom or new.email is distinct from old.email or new.role is distinct from old.role then
    perform public.log_audit('MODIFICATION_COMPTE', 'utilisateur', new.id,
      jsonb_build_object('nom', old.nom, 'email', old.email, 'role', old.role)::text,
      jsonb_build_object('nom', new.nom, 'email', new.email, 'role', new.role)::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_utilisateur_audit on public.utilisateur;
create trigger trg_utilisateur_audit
  after insert or update on public.utilisateur
  for each row execute function public.audit_utilisateur();

-- 5) Changement de mot de passe : lève le drapeau doit_changer_mot_de_passe (UC-C-27, UC-A-14, UC-E-30).
--    Le mot de passe lui-même est géré par Supabase Auth (jamais stocké ici).
create or replace function public.marquer_mot_de_passe_change()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.current_utilisateur_id();
begin
  if v_id is null then
    raise exception 'Accès refusé : compte inexistant ou désactivé' using errcode = '42501';
  end if;
  update public.utilisateur set doit_changer_mot_de_passe = false where id = v_id;
  perform public.log_audit('CHANGEMENT_MOT_DE_PASSE', 'utilisateur', v_id);
end;
$$;
revoke all on function public.marquer_mot_de_passe_change() from public, anon;
grant execute on function public.marquer_mot_de_passe_change() to authenticated;

-- 6) Préférence de réception push (UC-E-20).
create or replace function public.definir_preference_push(p_active boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.current_utilisateur_id();
begin
  if v_id is null then
    raise exception 'Accès refusé : compte inexistant ou désactivé' using errcode = '42501';
  end if;
  update public.utilisateur set preference_push = coalesce(p_active, true) where id = v_id;
end;
$$;
revoke all on function public.definir_preference_push(boolean) from public, anon;
grant execute on function public.definir_preference_push(boolean) to authenticated;

-- 7) Jetons FCM : enregistrement, renouvellement, changement d'association, suppression.
create or replace function public.enregistrer_jeton_appareil(
  p_token text,
  p_plateforme public.plateforme_appareil
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := public.current_utilisateur_id();
  v_jeton uuid;
begin
  if v_id is null then
    raise exception 'Accès refusé : compte inexistant ou désactivé' using errcode = '42501';
  end if;
  if p_token is null or length(btrim(p_token)) < 20 then
    raise exception 'Jeton FCM invalide';
  end if;
  -- Un jeton identifie un appareil : il est (ré)associé à l'utilisateur courant.
  insert into public.jeton_appareil (utilisateur_id, token, plateforme)
  values (v_id, btrim(p_token), p_plateforme)
  on conflict (token) do update
    set utilisateur_id = excluded.utilisateur_id,
        plateforme = excluded.plateforme,
        date_enregistrement = now()
  returning id into v_jeton;
  return v_jeton;
end;
$$;
revoke all on function public.enregistrer_jeton_appareil(text, public.plateforme_appareil) from public, anon;
grant execute on function public.enregistrer_jeton_appareil(text, public.plateforme_appareil) to authenticated;

-- Suppression de l'association à la déconnexion (le jeton ne doit plus recevoir de push).
create or replace function public.supprimer_jeton_appareil(p_token text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.jeton_appareil
  where token = p_token and utilisateur_id = public.current_utilisateur_id();
$$;
revoke all on function public.supprimer_jeton_appareil(text) from public, anon;
grant execute on function public.supprimer_jeton_appareil(text) to authenticated;
