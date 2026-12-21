-- D3 — Moteur commun d'import + cycle de vie des notes (fonctions RPC).
-- Cycle : importation -> BROUILLON -> VÉRIFICATION -> VALIDATION (-> publication, D4).
-- Le moteur (lot, erreurs, masquage, statistiques) est commun aux imports de notes (D3)
-- et de comptes (D1, via l'Edge Function admin-accounts).

-- ---------------------------------------------------------------------------
-- Utilitaires internes
-- ---------------------------------------------------------------------------
create or replace function public.exiger_role(p_roles public.role_utilisateur[])
returns public.role_utilisateur
language plpgsql stable security definer set search_path = public
as $$
declare
  v_role public.role_utilisateur := public.current_user_role();
begin
  if v_role is null or not (v_role = any (p_roles)) then
    raise exception 'Accès refusé : opération non autorisée pour votre rôle' using errcode = '42501';
  end if;
  return v_role;
end;
$$;
revoke all on function public.exiger_role(public.role_utilisateur[]) from public, anon, authenticated;

-- RG-14 : conserve la donnée brute rejetée en masquant les informations sensibles.
create or replace function public.masquer_ligne_import(p_ligne jsonb)
returns text
language plpgsql immutable
as $$
declare
  k text;
  v jsonb;
  s text;
  r jsonb := '{}'::jsonb;
begin
  if p_ligne is null or jsonb_typeof(p_ligne) <> 'object' then
    return left(coalesce(p_ligne::text, ''), 2000);
  end if;
  for k, v in select * from jsonb_each(p_ligne) loop
    s := case jsonb_typeof(v) when 'string' then v #>> '{}' else v::text end;
    if k ~* '(mot_?de_?passe|password|secret|token)' then
      s := '***';
    elsif k ~* '(e_?mail|courriel)' then
      s := regexp_replace(s, '^([^@]{1,2})[^@]*(@.*)$', '\1***\2');
    elsif k ~* 'matricule' then
      s := case when length(s) > 3 then repeat('*', length(s) - 3) || right(s, 3) else '***' end;
    end if;
    r := r || jsonb_build_object(k, left(s, 200));
  end loop;
  return left(r::text, 2000);
end;
$$;
revoke all on function public.masquer_ligne_import(jsonb) from public, anon;
grant execute on function public.masquer_ligne_import(jsonb) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Moteur commun : lot, erreurs, finalisation
-- ---------------------------------------------------------------------------
create or replace function public.creer_lot_import(
  p_type public.type_lot,
  p_role_cible public.role_utilisateur,
  p_nom_fichier text,
  p_chemin_fichier text,
  p_format public.format_fichier,
  p_nombre_lignes integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_acteur uuid := public.current_utilisateur_id();
  v_id uuid;
begin
  if p_type = 'NOTES' then
    perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
    if p_role_cible is not null then
      raise exception 'Un lot de notes n''a pas de rôle cible';
    end if;
  else
    perform public.exiger_role(array['ADMINISTRATEUR']::public.role_utilisateur[]);
    if p_role_cible is null or p_role_cible = 'ADMINISTRATEUR' then
      raise exception 'RG-06 : les comptes administrateurs ne peuvent pas être importés';
    end if;
  end if;
  if coalesce(p_nombre_lignes, -1) < 0 then
    raise exception 'Nombre de lignes invalide';
  end if;
  if p_chemin_fichier is null or p_chemin_fichier not like v_acteur::text || '/%' then
    raise exception 'Chemin de fichier invalide : le fichier doit être déposé dans votre espace de stockage';
  end if;
  insert into public.lot_import
    (type, role_cible, nom_fichier, chemin_fichier, format_fichier, nombre_lignes, auteur_id)
  values
    (p_type, p_role_cible, left(regexp_replace(coalesce(p_nom_fichier, 'import'), '^.*[\\/]', ''), 200),
     p_chemin_fichier, p_format, p_nombre_lignes, v_acteur)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.creer_lot_import(public.type_lot, public.role_utilisateur, text, text, public.format_fichier, integer) from public, anon;
grant execute on function public.creer_lot_import(public.type_lot, public.role_utilisateur, text, text, public.format_fichier, integer) to authenticated;

create or replace function public.enregistrer_erreur_import(
  p_lot_id uuid,
  p_numero_ligne integer,
  p_champ text,
  p_motif public.motif_erreur,
  p_ligne jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lot public.lot_import;
begin
  select * into v_lot from public.lot_import where id = p_lot_id;
  if not found or v_lot.auteur_id is distinct from public.current_utilisateur_id() then
    raise exception 'Lot d''import introuvable' using errcode = '42501';
  end if;
  if v_lot.statut_traitement <> 'EN_TRAITEMENT' then
    raise exception 'Le lot est déjà finalisé';
  end if;
  insert into public.ligne_erreur_import (numero_ligne, champ_concerne, motif, donnee_brute, lot_import_id)
  values (greatest(coalesce(p_numero_ligne, 0), 0), left(coalesce(p_champ, 'fichier'), 100), p_motif,
          public.masquer_ligne_import(p_ligne), p_lot_id);
end;
$$;
revoke all on function public.enregistrer_erreur_import(uuid, integer, text, public.motif_erreur, jsonb) from public, anon;
grant execute on function public.enregistrer_erreur_import(uuid, integer, text, public.motif_erreur, jsonb) to authenticated;

create or replace function public.finaliser_lot_import(
  p_lot_id uuid,
  p_nombre_lignes integer,
  p_reussies integer,
  p_erreurs integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lot public.lot_import;
begin
  select * into v_lot from public.lot_import where id = p_lot_id for update;
  if not found or v_lot.auteur_id is distinct from public.current_utilisateur_id() then
    raise exception 'Lot d''import introuvable' using errcode = '42501';
  end if;
  if v_lot.statut_traitement <> 'EN_TRAITEMENT' then
    raise exception 'Le lot est déjà finalisé';
  end if;
  update public.lot_import set
    nombre_lignes = greatest(p_nombre_lignes, p_reussies + p_erreurs),
    nombre_reussies = p_reussies,
    nombre_erreurs = p_erreurs,
    statut_traitement = case
      when p_reussies = 0 and p_erreurs > 0 then 'ECHOUE'
      when p_erreurs > 0 then 'TERMINE_AVEC_ERREURS'
      else 'TERMINE' end::public.statut_traitement_lot
  where id = p_lot_id;
  if v_lot.type = 'COMPTES' then
    perform public.log_audit('IMPORT_COMPTES', 'lot_import', p_lot_id, null,
      jsonb_build_object('reussies', p_reussies, 'erreurs', p_erreurs, 'role', v_lot.role_cible)::text);
  end if;
end;
$$;
revoke all on function public.finaliser_lot_import(uuid, integer, integer, integer) from public, anon;
grant execute on function public.finaliser_lot_import(uuid, integer, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Import des notes (UC-C-07, C-09 à C-13, C-14)
-- Chaque ligne : numero_ligne, matricule, code_matiere, annee_academique, semestre,
--                type_evaluation, libelle_evaluation, valeur
-- ---------------------------------------------------------------------------
create or replace function public.importer_lignes_notes(
  p_lot_id uuid,
  p_lignes jsonb,
  p_final boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lot public.lot_import;
  v_ligne jsonb;
  v_num integer;
  v_ok integer := 0;
  v_err integer := 0;
  v_motif public.motif_erreur;
  v_champ text;
  v_matricule text; v_code text; v_annee text; v_sem text; v_type_txt text;
  v_libelle text; v_valeur_txt text; v_valeur numeric;
  v_type public.type_evaluation;
  v_etudiant uuid; v_matiere uuid; v_annee_id uuid; v_semestre uuid; v_pm uuid;
  v_tot_ok integer; v_tot_err integer;
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  if p_lignes is null or jsonb_typeof(p_lignes) <> 'array' then
    raise exception 'Les lignes à importer doivent former un tableau JSON';
  end if;
  if jsonb_array_length(p_lignes) > 2000 then
    raise exception 'Trop de lignes dans un même appel (maximum 2000) : découpez l''envoi';
  end if;

  select * into v_lot from public.lot_import where id = p_lot_id for update;
  if not found or v_lot.type <> 'NOTES' or v_lot.auteur_id is distinct from public.current_utilisateur_id() then
    raise exception 'Lot d''import introuvable' using errcode = '42501';
  end if;
  if v_lot.statut_lot_import <> 'BROUILLON' or v_lot.statut_traitement <> 'EN_TRAITEMENT' then
    raise exception 'Le lot n''accepte plus de lignes';
  end if;

  for v_ligne in select * from jsonb_array_elements(p_lignes) loop
    v_num := case when (v_ligne ->> 'numero_ligne') ~ '^\d{1,9}$' then (v_ligne ->> 'numero_ligne')::integer else 0 end;
    v_motif := null; v_champ := null;
    v_matricule := upper(btrim(coalesce(v_ligne ->> 'matricule', '')));
    v_code := upper(btrim(coalesce(v_ligne ->> 'code_matiere', '')));
    v_annee := btrim(coalesce(v_ligne ->> 'annee_academique', ''));
    v_sem := upper(btrim(coalesce(v_ligne ->> 'semestre', '')));
    v_type_txt := upper(btrim(coalesce(v_ligne ->> 'type_evaluation', '')));
    v_libelle := btrim(coalesce(v_ligne ->> 'libelle_evaluation', ''));
    v_valeur_txt := replace(btrim(coalesce(v_ligne ->> 'valeur', '')), ',', '.');

    -- 1) Champs obligatoires
    if v_matricule = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'matricule';
    elsif v_code = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'code_matiere';
    elsif v_annee = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'annee_academique';
    elsif v_sem = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'semestre';
    elsif v_type_txt = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'type_evaluation';
    elsif v_libelle = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'libelle_evaluation';
    elsif v_valeur_txt = '' then v_motif := 'CHAMP_MANQUANT'; v_champ := 'valeur';
    end if;

    -- 2) Format : type d'évaluation et note
    if v_motif is null then
      v_type_txt := replace(replace(translate(v_type_txt, 'ÉÈÊËÔÖéèêëôö', 'EEEEOOEEEEOO'), ' ', '_'), '-', '_');
      v_type := case v_type_txt
        when 'CONTROLE_CONTINU' then 'CONTROLE_CONTINU' when 'CC' then 'CONTROLE_CONTINU'
        when 'EXAMEN' then 'EXAMEN' when 'EXAM' then 'EXAMEN'
        when 'TP' then 'TP' when 'AUTRE' then 'AUTRE' else null end;
      if v_type is null then v_motif := 'FORMAT_INVALIDE'; v_champ := 'type_evaluation'; end if;
    end if;
    if v_motif is null then
      if v_valeur_txt !~ '^\d{1,2}(\.\d{1,2})?$' then
        v_motif := 'NOTE_INVALIDE'; v_champ := 'valeur';
      else
        v_valeur := v_valeur_txt::numeric;
        if v_valeur < 0 or v_valeur > 20 then v_motif := 'NOTE_INVALIDE'; v_champ := 'valeur'; end if;
      end if;
    end if;

    -- 3) Cohérence semestre / année (UC-C-12)
    if v_motif is null and v_sem not in ('S1', 'S2') then v_motif := 'SEMESTRE_INVALIDE'; v_champ := 'semestre'; end if;
    if v_motif is null then
      select id into v_annee_id from public.annee_academique where lower(libelle) = lower(v_annee);
      if v_annee_id is null then v_motif := 'ANNEE_INVALIDE'; v_champ := 'annee_academique'; end if;
    end if;
    if v_motif is null then
      select id into v_semestre from public.semestre
        where annee_academique_id = v_annee_id and type = v_sem::public.type_semestre;
      if v_semestre is null then v_motif := 'SEMESTRE_INVALIDE'; v_champ := 'semestre'; end if;
    end if;

    -- 4) Étudiant (UC-C-09), matière et programmation (UC-C-10)
    if v_motif is null then
      select id into v_etudiant from public.etudiant where matricule = v_matricule;
      if v_etudiant is null then v_motif := 'MATRICULE_INCONNU'; v_champ := 'matricule'; end if;
    end if;
    if v_motif is null then
      select id into v_matiere from public.matiere where code = v_code;
      if v_matiere is null then v_motif := 'MATIERE_INCONNUE'; v_champ := 'code_matiere'; end if;
    end if;
    if v_motif is null then
      select id into v_pm from public.programmation_matiere
        where matiere_id = v_matiere and semestre_id = v_semestre and statut = 'ACTIVE';
      if v_pm is null then v_motif := 'MATIERE_INCONNUE'; v_champ := 'code_matiere'; end if;
    end if;

    -- 5) Doublons (RG-08) : fichier lui-même ou notes déjà enregistrées (UC-C-13)
    if v_motif is null and exists (
      select 1 from public.note
      where etudiant_id = v_etudiant and programmation_matiere_id = v_pm
        and lower(libelle_evaluation) = lower(v_libelle)
    ) then
      v_motif := 'DOUBLON'; v_champ := 'libelle_evaluation';
    end if;

    if v_motif is null then
      insert into public.note
        (type_evaluation, libelle_evaluation, valeur, statut, etudiant_id, programmation_matiere_id, lot_import_id, ligne_source)
      values (v_type, v_libelle, v_valeur, 'BROUILLON', v_etudiant, v_pm, p_lot_id, nullif(v_num, 0));
      v_ok := v_ok + 1;
    else
      insert into public.ligne_erreur_import (numero_ligne, champ_concerne, motif, donnee_brute, lot_import_id)
      values (v_num, v_champ, v_motif, public.masquer_ligne_import(v_ligne), p_lot_id);
      v_err := v_err + 1;
    end if;
  end loop;

  select count(*) into v_tot_ok from public.note where lot_import_id = p_lot_id;
  select count(*) into v_tot_err from public.ligne_erreur_import where lot_import_id = p_lot_id;
  update public.lot_import set
    nombre_reussies = v_tot_ok,
    nombre_erreurs = v_tot_err,
    nombre_lignes = greatest(nombre_lignes, v_tot_ok + v_tot_err)
  where id = p_lot_id;

  if p_final then
    update public.lot_import set statut_traitement = case
      when v_tot_ok = 0 and v_tot_err > 0 then 'ECHOUE'
      when v_tot_err > 0 then 'TERMINE_AVEC_ERREURS'
      else 'TERMINE' end::public.statut_traitement_lot
    where id = p_lot_id;
    perform public.log_audit('IMPORT_NOTES', 'lot_import', p_lot_id, null,
      jsonb_build_object('fichier', v_lot.nom_fichier, 'reussies', v_tot_ok, 'erreurs', v_tot_err)::text);
  end if;
  return jsonb_build_object('reussies', v_tot_ok, 'erreurs', v_tot_err, 'recues', v_ok + v_err);
end;
$$;
revoke all on function public.importer_lignes_notes(uuid, jsonb, boolean) from public, anon;
grant execute on function public.importer_lignes_notes(uuid, jsonb, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Contrôles de vérification (UC-C-11, C-12) — partagés par vérification et validation
-- ---------------------------------------------------------------------------
create or replace function public.controler_notes(p_note_ids uuid[])
returns table (note_id uuid, ligne_source integer, champ text, motif public.motif_erreur, donnee jsonb)
language sql stable security definer set search_path = public
as $$
  select n.id, n.ligne_source, 'code_matiere', 'MATIERE_INCONNUE'::public.motif_erreur,
         jsonb_build_object('matricule', e.matricule, 'code_matiere', m.code, 'libelle_evaluation', n.libelle_evaluation)
  from public.note n
  join public.etudiant e on e.id = n.etudiant_id
  join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
  join public.matiere m on m.id = pm.matiere_id
  where n.id = any (p_note_ids) and pm.statut <> 'ACTIVE'
  union all
  select n.id, n.ligne_source, 'valeur', 'NOTE_INVALIDE'::public.motif_erreur,
         jsonb_build_object('matricule', e.matricule, 'code_matiere', m.code, 'valeur', n.valeur)
  from public.note n
  join public.etudiant e on e.id = n.etudiant_id
  join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
  join public.matiere m on m.id = pm.matiere_id
  where n.id = any (p_note_ids) and (n.valeur < 0 or n.valeur > 20);
$$;
revoke all on function public.controler_notes(uuid[]) from public, anon, authenticated;

-- UC-C-17 : lance la vérification d'un lot (BROUILLON -> EN_VERIFICATION).
create or replace function public.lancer_verification_lot(p_lot_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lot public.lot_import;
  v_ids uuid[];
  v_anomalies integer;
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  select * into v_lot from public.lot_import where id = p_lot_id and type = 'NOTES' for update;
  if not found then raise exception 'Lot d''import introuvable'; end if;
  if v_lot.statut_lot_import <> 'BROUILLON' then
    raise exception 'Seul un lot en brouillon peut être soumis à vérification (statut actuel : %)', v_lot.statut_lot_import;
  end if;
  if v_lot.statut_traitement = 'EN_TRAITEMENT' then
    raise exception 'L''import de ce lot n''est pas terminé';
  end if;
  select coalesce(array_agg(id), '{}') into v_ids
    from public.note where lot_import_id = p_lot_id and statut = 'BROUILLON';
  if coalesce(array_length(v_ids, 1), 0) = 0 then
    raise exception 'Aucune note en brouillon à vérifier dans ce lot';
  end if;

  select count(*) into v_anomalies from public.controler_notes(v_ids);
  if v_anomalies > 0 then
    insert into public.ligne_erreur_import (numero_ligne, champ_concerne, motif, donnee_brute, lot_import_id)
    select coalesce(c.ligne_source, 0), c.champ, c.motif, public.masquer_ligne_import(c.donnee), p_lot_id
    from public.controler_notes(v_ids) c
    where not exists (
      select 1 from public.ligne_erreur_import x
      where x.lot_import_id = p_lot_id and x.numero_ligne = coalesce(c.ligne_source, 0)
        and x.champ_concerne = c.champ and x.motif = c.motif
    );
    return jsonb_build_object('ok', false, 'anomalies', v_anomalies);
  end if;

  update public.note set statut = 'EN_VERIFICATION' where id = any (v_ids);
  update public.lot_import set statut_lot_import = 'EN_VERIFICATION' where id = p_lot_id;
  perform public.log_audit('LANCEMENT_VERIFICATION', 'lot_import', p_lot_id, 'BROUILLON', 'EN_VERIFICATION');
  return jsonb_build_object('ok', true, 'anomalies', 0, 'notes', array_length(v_ids, 1));
end;
$$;
revoke all on function public.lancer_verification_lot(uuid) from public, anon;
grant execute on function public.lancer_verification_lot(uuid) to authenticated;

-- UC-C-18 : valide un lot vérifié (EN_VERIFICATION -> VALIDE ; notes -> VALIDEE).
create or replace function public.valider_lot(p_lot_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lot public.lot_import;
  v_ids uuid[];
  v_anomalies integer;
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  select * into v_lot from public.lot_import where id = p_lot_id and type = 'NOTES' for update;
  if not found then raise exception 'Lot d''import introuvable'; end if;
  if v_lot.statut_lot_import <> 'EN_VERIFICATION' then
    raise exception 'Le lot doit être en vérification pour être validé (statut actuel : %)', v_lot.statut_lot_import;
  end if;
  select coalesce(array_agg(id), '{}') into v_ids
    from public.note where lot_import_id = p_lot_id and statut = 'EN_VERIFICATION';
  select count(*) into v_anomalies from public.controler_notes(v_ids);
  if v_anomalies > 0 then
    return jsonb_build_object('ok', false, 'anomalies', v_anomalies);
  end if;
  update public.note set statut = 'VALIDEE' where id = any (v_ids);
  update public.lot_import set statut_lot_import = 'VALIDE' where id = p_lot_id;
  perform public.log_audit('VALIDATION_NOTES', 'lot_import', p_lot_id, 'EN_VERIFICATION', 'VALIDE',
    'INFO', public.current_utilisateur_id());
  return jsonb_build_object('ok', true, 'notes', coalesce(array_length(v_ids, 1), 0));
end;
$$;
revoke all on function public.valider_lot(uuid) from public, anon;
grant execute on function public.valider_lot(uuid) to authenticated;

-- Abandon d'un lot non validé : les notes non validées sont supprimées, l'historique du lot est conservé.
create or replace function public.rejeter_lot(p_lot_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lot public.lot_import;
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  select * into v_lot from public.lot_import where id = p_lot_id and type = 'NOTES' for update;
  if not found then raise exception 'Lot d''import introuvable'; end if;
  if v_lot.statut_lot_import not in ('BROUILLON', 'EN_VERIFICATION') then
    raise exception 'Un lot % ne peut plus être rejeté', v_lot.statut_lot_import;
  end if;
  delete from public.note where lot_import_id = p_lot_id and statut in ('BROUILLON', 'EN_VERIFICATION');
  update public.lot_import set statut_lot_import = 'REJETE' where id = p_lot_id;
  perform public.log_audit('AUTRE', 'lot_import', p_lot_id, v_lot.statut_lot_import::text, 'REJETE');
end;
$$;
revoke all on function public.rejeter_lot(uuid) from public, anon;
grant execute on function public.rejeter_lot(uuid) to authenticated;

-- Après retrait + correction (UC-C-21/22) : nouvelle vérification et validation des notes
-- repassées en EN_VERIFICATION dans un semestre. Les notes d'un lot encore en cours de
-- traitement initial ne sont pas concernées.
create or replace function public.valider_corrections_semestre(p_semestre_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ids uuid[];
  v_anomalies integer;
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  select coalesce(array_agg(n.id), '{}') into v_ids
  from public.note n
  join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
  left join public.lot_import l on l.id = n.lot_import_id
  where pm.semestre_id = p_semestre_id and n.statut = 'EN_VERIFICATION'
    and (l.id is null or l.statut_lot_import = 'VALIDE');
  if coalesce(array_length(v_ids, 1), 0) = 0 then
    return jsonb_build_object('ok', true, 'notes', 0);
  end if;
  select count(*) into v_anomalies from public.controler_notes(v_ids);
  if v_anomalies > 0 then
    return jsonb_build_object('ok', false, 'anomalies', v_anomalies);
  end if;
  update public.note set statut = 'VALIDEE' where id = any (v_ids);
  perform public.log_audit('VALIDATION_NOTES', 'semestre', p_semestre_id, 'EN_VERIFICATION', 'VALIDEE',
    'INFO', public.current_utilisateur_id());
  return jsonb_build_object('ok', true, 'notes', array_length(v_ids, 1));
end;
$$;
revoke all on function public.valider_corrections_semestre(uuid) from public, anon;
grant execute on function public.valider_corrections_semestre(uuid) to authenticated;
