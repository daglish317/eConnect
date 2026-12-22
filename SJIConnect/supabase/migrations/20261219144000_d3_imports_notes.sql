-- D3 — Imports et gestion des notes : structure, intégrité, RLS, stockage.
-- Tables (existantes dans remote_schema) : lot_import, ligne_erreur_import, note.
-- RG couvertes : RG-06 (volet import), RG-08, RG-10, RG-14.

-- ---------------------------------------------------------------------------
-- 1) Alignement sur le diagramme de classes (LotImport.statutTraitement / formatFichier)
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.format_fichier as enum ('CSV', 'EXCEL');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.statut_traitement_lot as enum ('EN_TRAITEMENT', 'TERMINE', 'TERMINE_AVEC_ERREURS', 'ECHOUE');
exception when duplicate_object then null; end $$;

alter table public.lot_import
  add column if not exists format_fichier public.format_fichier not null default 'CSV',
  add column if not exists statut_traitement public.statut_traitement_lot not null default 'EN_TRAITEMENT';

-- RG-06 : jamais d'import de comptes administrateurs.
alter table public.lot_import drop constraint if exists chk_lot_role_cible_pas_admin;
alter table public.lot_import
  add constraint chk_lot_role_cible_pas_admin check (role_cible is distinct from 'ADMINISTRATEUR');
alter table public.lot_import drop constraint if exists chk_lot_notes_sans_role;
alter table public.lot_import
  add constraint chk_lot_notes_sans_role check (type <> 'NOTES' or role_cible is null);

create index if not exists idx_lot_import_auteur_date on public.lot_import (auteur_id, date_import desc);
create index if not exists idx_lot_import_type_statut on public.lot_import (type, statut_lot_import);

-- Notes : barème 0–20, ligne source (traçabilité vers le fichier), index de consultation.
alter table public.note add column if not exists ligne_source integer;
alter table public.note drop constraint if exists chk_note_valeur_max;
alter table public.note add constraint chk_note_valeur_max check (valeur <= 20);
create index if not exists idx_note_statut on public.note (statut);
create index if not exists idx_note_lot_statut on public.note (lot_import_id, statut);

-- ---------------------------------------------------------------------------
-- 2) Garde-fous sur les notes
-- ---------------------------------------------------------------------------
create or replace function public.est_programmation_publiee(p_programmation_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
    from public.programmation_matiere pm
    join public.publication p on p.semestre_id = pm.semestre_id and p.statut = 'ACTIVE'
    where pm.id = p_programmation_id
  );
$$;
revoke all on function public.est_programmation_publiee(uuid) from public, anon;
grant execute on function public.est_programmation_publiee(uuid) to authenticated;

create or replace function public.check_note_ecriture()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_semestre uuid;
begin
  new.libelle_evaluation := btrim(new.libelle_evaluation);
  if new.libelle_evaluation = '' then
    raise exception 'Le libellé de l''évaluation est obligatoire';
  end if;
  if tg_op = 'INSERT' then
    return new;
  end if;

  if new.etudiant_id <> old.etudiant_id
     or new.programmation_matiere_id <> old.programmation_matiere_id
     or new.lot_import_id is distinct from old.lot_import_id then
    raise exception 'L''étudiant, la programmation et le lot d''une note ne sont pas modifiables';
  end if;

  if new.valeur <> old.valeur
     or new.libelle_evaluation <> old.libelle_evaluation
     or new.type_evaluation <> old.type_evaluation then
    if old.statut = 'REJETEE' then
      raise exception 'Une note rejetée ne peut pas être modifiée';
    elsif old.statut = 'VALIDEE' then
      -- UC-C-21 : une note publiée n'est corrigée qu'après retrait de la publication.
      select pm.semestre_id into v_semestre
        from public.programmation_matiere pm where pm.id = old.programmation_matiere_id;
      if exists (select 1 from public.publication p where p.semestre_id = v_semestre and p.statut = 'ACTIVE') then
        raise exception 'Retirez d''abord la publication du semestre avant de corriger une note publiée';
      end if;
      -- Retour à EN_VERIFICATION : nouvelle vérification et validation obligatoires.
      new.statut := 'EN_VERIFICATION';
    end if;
  end if;

  if new.statut <> old.statut and not (
       (old.statut = 'BROUILLON' and new.statut in ('EN_VERIFICATION', 'REJETEE'))
    or (old.statut = 'EN_VERIFICATION' and new.statut in ('VALIDEE', 'REJETEE'))
    or (old.statut = 'VALIDEE' and new.statut = 'EN_VERIFICATION')
  ) then
    raise exception 'Transition de statut de note interdite : % -> %', old.statut, new.statut;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_note_ecriture on public.note;
create trigger trg_note_ecriture
  before insert or update on public.note
  for each row execute function public.check_note_ecriture();

create or replace function public.audit_note()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_utilisateur_id() is not null
     and (new.valeur <> old.valeur or new.libelle_evaluation <> old.libelle_evaluation
          or new.type_evaluation <> old.type_evaluation) then
    perform public.log_audit('MODIFICATION_NOTE', 'note', new.id,
      jsonb_build_object('valeur', old.valeur, 'libelle', old.libelle_evaluation,
                         'type', old.type_evaluation, 'statut', old.statut)::text,
      jsonb_build_object('valeur', new.valeur, 'libelle', new.libelle_evaluation,
                         'type', new.type_evaluation, 'statut', new.statut)::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_note_audit on public.note;
create trigger trg_note_audit
  after update on public.note
  for each row execute function public.audit_note();

-- ---------------------------------------------------------------------------
-- 3) Privilèges et RLS
-- ---------------------------------------------------------------------------
-- Notes : lecture + correction des valeurs uniquement ; création/statuts via RPC.
revoke insert, delete on public.note from authenticated;
revoke update on public.note from authenticated;
grant update (valeur, libelle_evaluation, type_evaluation) on public.note to authenticated;
revoke insert, update, delete on public.lot_import from authenticated;
revoke insert, update, delete on public.ligne_erreur_import from authenticated;

drop policy if exists note_select_temp on public.note;
drop policy if exists note_select on public.note;
drop policy if exists note_update on public.note;
drop policy if exists note_insert on public.note;
drop policy if exists note_delete on public.note;

-- RG-03 / RG-10 : l'étudiant ne lit que SES notes VALIDÉES d'un semestre PUBLIÉ (ACTIVE).
create policy note_select on public.note
  for select to authenticated
  using (
    public.current_user_role() = 'COORDONNATEUR'
    or (
      etudiant_id = public.current_etudiant_id()
      and statut = 'VALIDEE'
      and public.est_programmation_publiee(programmation_matiere_id)
    )
  );
create policy note_update on public.note
  for update to authenticated
  using (public.current_user_role() = 'COORDONNATEUR')
  with check (public.current_user_role() = 'COORDONNATEUR');
create policy note_insert on public.note for insert to authenticated with check (false);
create policy note_delete on public.note for delete to authenticated using (false);

drop policy if exists lot_import_select on public.lot_import;
drop policy if exists lot_import_insert on public.lot_import;
drop policy if exists lot_import_update on public.lot_import;
drop policy if exists lot_import_delete on public.lot_import;
create policy lot_import_select on public.lot_import
  for select to authenticated
  using (
    (public.current_user_role() = 'COORDONNATEUR' and type = 'NOTES')
    or (public.current_user_role() = 'ADMINISTRATEUR' and type = 'COMPTES')
  );
create policy lot_import_insert on public.lot_import for insert to authenticated with check (false);
create policy lot_import_update on public.lot_import for update to authenticated using (false);
create policy lot_import_delete on public.lot_import for delete to authenticated using (false);

drop policy if exists ligne_erreur_import_select on public.ligne_erreur_import;
drop policy if exists ligne_erreur_import_insert on public.ligne_erreur_import;
drop policy if exists ligne_erreur_import_update on public.ligne_erreur_import;
drop policy if exists ligne_erreur_import_delete on public.ligne_erreur_import;
create policy ligne_erreur_import_select on public.ligne_erreur_import
  for select to authenticated
  using (
    exists (
      select 1 from public.lot_import l
      where l.id = ligne_erreur_import.lot_import_id
        and (
          (public.current_user_role() = 'COORDONNATEUR' and l.type = 'NOTES')
          or (public.current_user_role() = 'ADMINISTRATEUR' and l.type = 'COMPTES')
        )
    )
  );
create policy ligne_erreur_import_insert on public.ligne_erreur_import for insert to authenticated with check (false);
create policy ligne_erreur_import_update on public.ligne_erreur_import for update to authenticated using (false);
create policy ligne_erreur_import_delete on public.ligne_erreur_import for delete to authenticated using (false);

-- ---------------------------------------------------------------------------
-- 4) Stockage des fichiers originaux (Supabase Storage)
--    Chemin imposé : <utilisateur.id>/<horodatage>_<nom du fichier>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'imports-originaux', 'imports-originaux', false, 10485760,
  array[
    'text/csv', 'text/plain', 'application/csv', 'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream'
  ]
)
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists imports_originaux_insert on storage.objects;
create policy imports_originaux_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'imports-originaux'
    and public.current_user_role() in ('COORDONNATEUR', 'ADMINISTRATEUR')
    and (storage.foldername(name))[1] = public.current_utilisateur_id()::text
  );
drop policy if exists imports_originaux_select on storage.objects;
create policy imports_originaux_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'imports-originaux'
    and public.current_user_role() in ('COORDONNATEUR', 'ADMINISTRATEUR')
    and (storage.foldername(name))[1] = public.current_utilisateur_id()::text
  );
