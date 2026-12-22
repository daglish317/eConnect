-- Utilitaires de test : simulent les rôles PostgREST (authenticated + JWT) sur Postgres.
-- Usage : psql -f 00_helpers.sql -f 10_d1_comptes.sql ... (voir README.md). Chaque fichier
-- s'exécute dans une transaction annulée à la fin (la base de test reste propre).
create schema if not exists t;
grant usage on schema t to public;

create table if not exists t.ids (name text primary key, auth_id uuid, util_id uuid);
grant select on t.ids to public;

create or replace function t.as_pg() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claim.sub', '', true); end $$;

create or replace function t.as_user(p_name text) returns void language plpgsql as $$
declare v uuid;
begin
  reset role;
  select auth_id into v from t.ids where name = p_name;
  perform set_config('request.jwt.claim.sub', coalesce(v::text, ''), true);
  set local role authenticated;
end $$;

create or replace function t.as_anon() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claim.sub', '', true); set local role anon; end $$;

create or replace function t.as_service() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claim.sub', '', true); set local role service_role; end $$;

-- Retourne le message d'erreur d'une instruction (NULL si elle réussit).
create or replace function t.fails(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return null;
exception when others then
  return sqlerrm;
end $$;

create or replace function t.n(p_sql text) returns bigint language plpgsql as $$
declare v bigint;
begin execute 'select count(*) from (' || p_sql || ') q' into v; return v; end $$;

create or replace function t.uid(p_name text) returns uuid language sql stable as $$
  select util_id from t.ids where name = p_name $$;

-- Jeu de données : 2 admins, 1 coordonnateur, 2 étudiants, année 2026-2027 (S1/S2), 2 matières.
create or replace function t.seed() returns void language plpgsql as $$
declare
  v_auth uuid; v_util uuid; r record;
begin
  perform t.as_pg();
  for r in select * from (values
      ('admin1','admin1@saintjeaningenieur.org','ADMINISTRATEUR'),
      ('admin2','admin2@saintjeaningenieur.org','ADMINISTRATEUR'),
      ('coord','coord@saintjeaningenieur.org','COORDONNATEUR'),
      ('etu1','etu1@saintjeaningenieur.org','ETUDIANT'),
      ('etu2','etu2@saintjeaningenieur.org','ETUDIANT')) as x(n,e,ro) loop
    v_auth := gen_random_uuid();
    insert into auth.users(id, email) values (v_auth, r.e);
    insert into public.utilisateur(auth_user_id, email, nom, role) values (v_auth, r.e, r.n, r.ro::public.role_utilisateur) returning id into v_util;
    insert into t.ids values (r.n, v_auth, v_util);
  end loop;
  insert into public.etudiant(matricule, programme, niveau, utilisateur_id) values ('SJI001','Informatique','L3', t.uid('etu1'));
  insert into public.etudiant(matricule, programme, niveau, utilisateur_id) values ('SJI002','Informatique','L3', t.uid('etu2'));
  insert into public.annee_academique(libelle, date_debut, date_fin) values ('2026-2027','2026-09-01','2027-07-31');
  insert into public.semestre(type, date_debut, date_fin, annee_academique_id)
    select 'S1','2026-09-01','2027-01-31', id from public.annee_academique where libelle='2026-2027';
  insert into public.semestre(type, date_debut, date_fin, annee_academique_id)
    select 'S2','2027-02-01','2027-07-31', id from public.annee_academique where libelle='2026-2027';
  insert into public.matiere(code, intitule, credits) values ('mat101','Algorithmique',4), ('MAT102','Bases de données',3);
  insert into public.programmation_matiere(matiere_id, semestre_id)
    select m.id, s.id from public.matiere m, public.semestre s where s.type='S1';
end $$;
