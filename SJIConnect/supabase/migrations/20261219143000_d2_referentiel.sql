-- D2 — Référentiel académique et configuration
-- Tables (existantes dans remote_schema) : annee_academique, semestre, matiere,
-- programmation_matiere, configuration_systeme.
-- Cette migration ajoute : contraintes de cohérence, RLS définitives, RPC métier, journalisation.
-- RG couvertes : RG-07, RG-11, RG-15 (+ règles de cohérence semestre/année).

-- ---------------------------------------------------------------------------
-- 1) Règles d'intégrité
-- ---------------------------------------------------------------------------
-- Normalisation du code matière (unicité insensible à la casse).
create or replace function public.normaliser_matiere()
returns trigger
language plpgsql
as $$
begin
  new.code := upper(btrim(new.code));
  new.intitule := btrim(new.intitule);
  if new.code = '' or new.intitule = '' then
    raise exception 'Le code et l''intitulé de la matière sont obligatoires';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_matiere_normaliser on public.matiere;
create trigger trg_matiere_normaliser
  before insert or update on public.matiere
  for each row execute function public.normaliser_matiere();

create or replace function public.normaliser_annee()
returns trigger
language plpgsql
as $$
begin
  new.libelle := btrim(new.libelle);
  if new.libelle = '' then
    raise exception 'Le libellé de l''année académique est obligatoire';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_annee_normaliser on public.annee_academique;
create trigger trg_annee_normaliser
  before insert or update on public.annee_academique
  for each row execute function public.normaliser_annee();

-- Un semestre reste dans les bornes de son année et ne chevauche pas l'autre semestre (S1/S2).
create or replace function public.check_semestre_coherence()
returns trigger
language plpgsql
as $$
declare
  v_annee public.annee_academique;
begin
  select * into v_annee from public.annee_academique where id = new.annee_academique_id;
  if not found then
    raise exception 'Année académique introuvable';
  end if;
  if new.date_debut < v_annee.date_debut or new.date_fin > v_annee.date_fin then
    raise exception 'Les dates du semestre doivent être comprises dans l''année académique % (% au %)',
      v_annee.libelle, v_annee.date_debut, v_annee.date_fin;
  end if;
  if exists (
    select 1 from public.semestre s
    where s.annee_academique_id = new.annee_academique_id
      and s.id <> new.id
      and s.date_debut <= new.date_fin and s.date_fin >= new.date_debut
  ) then
    raise exception 'Les dates du semestre chevauchent l''autre semestre de la même année';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_semestre_coherence on public.semestre;
create trigger trg_semestre_coherence
  before insert or update of date_debut, date_fin, annee_academique_id on public.semestre
  for each row execute function public.check_semestre_coherence();

-- Une année ne peut pas être raccourcie au point d'exclure l'un de ses semestres.
create or replace function public.check_annee_coherence()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1 from public.semestre s
    where s.annee_academique_id = new.id
      and (s.date_debut < new.date_debut or s.date_fin > new.date_fin)
  ) then
    raise exception 'Les nouvelles dates excluent un semestre existant de cette année';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_annee_coherence on public.annee_academique;
create trigger trg_annee_coherence
  before update of date_debut, date_fin on public.annee_academique
  for each row execute function public.check_annee_coherence();

-- RG-11 : l'identité d'une programmation ne change pas ; seul son statut évolue.
create or replace function public.check_programmation_immuable()
returns trigger
language plpgsql
as $$
begin
  if new.matiere_id <> old.matiere_id or new.semestre_id <> old.semestre_id then
    raise exception 'Une programmation ne peut pas être déplacée : retirez-la puis programmez la matière à nouveau';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_programmation_immuable on public.programmation_matiere;
create trigger trg_programmation_immuable
  before update on public.programmation_matiere
  for each row execute function public.check_programmation_immuable();

-- Configuration : domaine normalisé, auteur de la dernière modification (date : trigger D1).
create or replace function public.check_configuration_valide()
returns trigger
language plpgsql
as $$
begin
  new.domaine_institutionnel := lower(btrim(new.domaine_institutionnel));
  if new.domaine_institutionnel !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' then
    raise exception 'Domaine institutionnel invalide (attendu : ex. saintjeaningenieur.com, sans « @ »)';
  end if;
  if tg_op = 'UPDATE' then
    new.modifie_par := coalesce(public.current_utilisateur_id(), new.modifie_par);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_configuration_valide on public.configuration_systeme;
create trigger trg_configuration_valide
  before insert or update on public.configuration_systeme
  for each row execute function public.check_configuration_valide();

-- ---------------------------------------------------------------------------
-- 2) Journalisation (mécanisme central D4)
-- ---------------------------------------------------------------------------
create or replace function public.audit_referentiel()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_acteur uuid := public.current_utilisateur_id();
  v_type public.type_action_audit;
  v_old text := case when tg_op = 'INSERT' then null else to_jsonb(old)::text end;
  v_new text := to_jsonb(new)::text;
begin
  if v_acteur is null then
    return new;
  end if;
  if tg_table_name = 'annee_academique' then
    v_type := case tg_op when 'INSERT' then 'CREATION_ANNEE_ACADEMIQUE' else 'MODIFICATION_ANNEE_ACADEMIQUE' end;
  elsif tg_table_name = 'semestre' then
    v_type := case tg_op when 'INSERT' then 'CREATION_SEMESTRE' else 'MODIFICATION_SEMESTRE' end;
  elsif tg_table_name = 'matiere' then
    v_type := case tg_op when 'INSERT' then 'CREATION_MATIERE' else 'MODIFICATION_MATIERE' end;
  elsif tg_table_name = 'programmation_matiere' then
    if tg_op = 'INSERT' or (old.statut = 'RETIREE' and new.statut = 'ACTIVE') then
      v_type := 'CREATION_PROGRAMMATION_MATIERE';
    elsif old.statut = 'ACTIVE' and new.statut = 'RETIREE' then
      v_type := 'RETRAIT_PROGRAMMATION_MATIERE';
    else
      return new;
    end if;
  elsif tg_table_name = 'configuration_systeme' then
    v_type := 'MODIFICATION_CONFIG';
  else
    return new;
  end if;
  perform public.log_audit(v_type, tg_table_name, new.id, v_old, v_new, 'INFO', v_acteur);
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['annee_academique','semestre','matiere','programmation_matiere','configuration_systeme']
  loop
    execute format('drop trigger if exists trg_%1$s_audit on public.%1$I', t);
    execute format(
      'create trigger trg_%1$s_audit after insert or update on public.%1$I for each row execute function public.audit_referentiel()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 3) Politiques RLS (le référentiel n'est pas une donnée personnelle : lecture pour
--    tout compte actif ; écriture réservée au coordonnateur ; jamais de suppression, RG-11)
-- ---------------------------------------------------------------------------
drop policy if exists programmation_matiere_select_temp on public.programmation_matiere;

do $$
declare
  t text;
begin
  foreach t in array array['annee_academique','semestre','matiere','programmation_matiere']
  loop
    execute format('drop policy if exists %1$s_select on public.%1$I', t);
    execute format('drop policy if exists %1$s_insert on public.%1$I', t);
    execute format('drop policy if exists %1$s_update on public.%1$I', t);
    execute format('drop policy if exists %1$s_delete on public.%1$I', t);
    execute format('create policy %1$s_select on public.%1$I for select to authenticated using (public.current_user_role() is not null)', t);
    execute format('create policy %1$s_insert on public.%1$I for insert to authenticated with check (public.current_user_role() = ''COORDONNATEUR'')', t);
    execute format('create policy %1$s_update on public.%1$I for update to authenticated using (public.current_user_role() = ''COORDONNATEUR'') with check (public.current_user_role() = ''COORDONNATEUR'')', t);
    execute format('create policy %1$s_delete on public.%1$I for delete to authenticated using (false)', t);
  end loop;
end $$;

-- Les colonnes d'identité d'une programmation sont fixées à la création ;
-- le semestre « en cours » ne se change que via definir_semestre_en_cours().
revoke update on public.semestre from authenticated;
grant update (type, date_debut, date_fin) on public.semestre to authenticated;
revoke update on public.programmation_matiere from authenticated;
revoke insert on public.programmation_matiere from authenticated;   -- via programmer_matiere()
revoke insert on public.semestre from authenticated;
grant insert (type, date_debut, date_fin, annee_academique_id) on public.semestre to authenticated;

-- ---------------------------------------------------------------------------
-- 4) RPC métier
-- ---------------------------------------------------------------------------
-- RG-07 : un seul semestre « en cours » sur toute la plateforme.
create or replace function public.definir_semestre_en_cours(p_semestre_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() is distinct from 'COORDONNATEUR' then
    raise exception 'Accès refusé : réservé au coordonnateur' using errcode = '42501';
  end if;
  if not exists (select 1 from public.semestre where id = p_semestre_id) then
    raise exception 'Semestre introuvable';
  end if;
  update public.semestre set est_en_cours = false where est_en_cours and id <> p_semestre_id;
  update public.semestre set est_en_cours = true where id = p_semestre_id and not est_en_cours;
end;
$$;
revoke all on function public.definir_semestre_en_cours(uuid) from public, anon;
grant execute on function public.definir_semestre_en_cours(uuid) to authenticated;

-- Aucun semestre en cours (fin de période).
create or replace function public.retirer_semestre_en_cours()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() is distinct from 'COORDONNATEUR' then
    raise exception 'Accès refusé : réservé au coordonnateur' using errcode = '42501';
  end if;
  update public.semestre set est_en_cours = false where est_en_cours;
end;
$$;
revoke all on function public.retirer_semestre_en_cours() from public, anon;
grant execute on function public.retirer_semestre_en_cours() to authenticated;

-- Programme une matière dans un semestre (réactive une programmation retirée, RG-11).
create or replace function public.programmer_matiere(p_matiere_id uuid, p_semestre_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if public.current_user_role() is distinct from 'COORDONNATEUR' then
    raise exception 'Accès refusé : réservé au coordonnateur' using errcode = '42501';
  end if;
  if not exists (select 1 from public.matiere where id = p_matiere_id) then
    raise exception 'Matière introuvable';
  end if;
  if not exists (select 1 from public.semestre where id = p_semestre_id) then
    raise exception 'Semestre introuvable';
  end if;
  select id into v_id from public.programmation_matiere
    where matiere_id = p_matiere_id and semestre_id = p_semestre_id;
  if v_id is null then
    insert into public.programmation_matiere (matiere_id, semestre_id)
      values (p_matiere_id, p_semestre_id) returning id into v_id;
  else
    update public.programmation_matiere set statut = 'ACTIVE' where id = v_id and statut = 'RETIREE';
  end if;
  return v_id;
end;
$$;
revoke all on function public.programmer_matiere(uuid, uuid) from public, anon;
grant execute on function public.programmer_matiere(uuid, uuid) to authenticated;

-- Retire une programmation sans effacer l'historique (notes déjà saisies conservées).
create or replace function public.retirer_programmation(p_programmation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() is distinct from 'COORDONNATEUR' then
    raise exception 'Accès refusé : réservé au coordonnateur' using errcode = '42501';
  end if;
  update public.programmation_matiere set statut = 'RETIREE'
    where id = p_programmation_id and statut = 'ACTIVE';
  if not found then
    raise exception 'Programmation introuvable ou déjà retirée';
  end if;
end;
$$;
revoke all on function public.retirer_programmation(uuid) from public, anon;
grant execute on function public.retirer_programmation(uuid) to authenticated;
