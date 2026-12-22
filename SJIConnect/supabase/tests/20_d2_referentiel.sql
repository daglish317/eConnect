\set ON_ERROR_STOP on
begin;
select t.seed();
do $$
declare v_s1 uuid; v_s2 uuid; v_mat uuid; v_pm uuid; v_pm2 uuid; v_an uuid; r text;
begin
  select id into v_s1 from public.semestre where type='S1';
  select id into v_s2 from public.semestre where type='S2';
  select id into v_an from public.annee_academique limit 1;

  assert (select code from public.matiere where intitule='Algorithmique') = 'MAT101', 'code matière normalisé en majuscules';

  -- Écriture : coordonnateur seulement
  perform t.as_user('etu1');
  assert t.fails($f$insert into public.annee_academique(libelle,date_debut,date_fin) values ('2030','2030-01-01','2030-12-31')$f$) is not null, 'étudiant : écriture année refusée';
  assert t.n('select 1 from public.annee_academique') = 1, 'étudiant : lecture du référentiel';
  perform t.as_user('admin1');
  assert t.fails($f$insert into public.matiere(code,intitule,credits) values ('X','x',1)$f$) is not null, 'admin : écriture matière refusée';

  perform t.as_user('coord');
  insert into public.annee_academique(libelle,date_debut,date_fin) values ('2027-2028','2027-09-01','2028-07-31');
  -- RG-15 : un seul S1 par année
  assert t.fails(format($f$insert into public.semestre(type,date_debut,date_fin,annee_academique_id) values ('S1','2026-10-01','2026-11-01',%L)$f$, v_an)) is not null, 'RG-15 : deux S1 refusés';
  -- dates hors année
  assert t.fails(format($f$insert into public.semestre(type,date_debut,date_fin,annee_academique_id) values ('S1','2029-01-01','2029-02-01',%L)$f$, (select id from public.annee_academique where libelle='2027-2028'))) like 'Les dates du semestre doivent%', 'semestre hors année refusé';
  -- chevauchement
  insert into public.semestre(type,date_debut,date_fin,annee_academique_id)
    select 'S1','2027-09-01','2028-01-31', id from public.annee_academique where libelle='2027-2028';
  assert t.fails($f$insert into public.semestre(type,date_debut,date_fin,annee_academique_id) select 'S2','2028-01-15','2028-06-30', id from public.annee_academique where libelle='2027-2028'$f$) like '%chevauchent%', 'chevauchement refusé';

  -- RG-07 : un seul semestre en cours
  perform public.definir_semestre_en_cours(v_s1);
  perform public.definir_semestre_en_cours(v_s2);
  assert (select count(*) from public.semestre where est_en_cours) = 1 and (select est_en_cours from public.semestre where id=v_s2), 'RG-07 : un seul semestre en cours';
  assert t.fails(format('update public.semestre set est_en_cours = true where id=%L', v_s1)) is not null, 'est_en_cours non modifiable directement';
  perform public.retirer_semestre_en_cours();
  assert (select count(*) from public.semestre where est_en_cours) = 0, 'plus de semestre en cours';

  -- Matières : doublon insensible à la casse
  assert t.fails($f$insert into public.matiere(code,intitule,credits) values (' mat102 ','dup',2)$f$) is not null, 'code matière unique';
  assert t.fails($f$insert into public.matiere(code,intitule,credits) values ('MAT9','x',0)$f$) is not null, 'crédits > 0';

  -- RG-11 : programmation retirée conservée, réactivable ; suppression interdite
  select id into v_mat from public.matiere where code='MAT102';
  v_pm := public.programmer_matiere(v_mat, v_s1);
  perform public.retirer_programmation(v_pm);
  assert (select statut from public.programmation_matiere where id=v_pm) = 'RETIREE', 'programmation retirée';
  assert public.programmer_matiere(v_mat, v_s1) = v_pm, 'reprogrammation = réactivation';
  assert (select statut from public.programmation_matiere where id=v_pm) = 'ACTIVE', 'programmation réactivée';
  v_pm2 := public.programmer_matiere(v_mat, v_s2);
  assert v_pm2 <> v_pm, 'programmation dans un autre semestre';
  delete from public.programmation_matiere where id = v_pm;
  assert exists (select 1 from public.programmation_matiere where id = v_pm), 'suppression de programmation sans effet';
  delete from public.matiere where id = v_mat;
  assert exists (select 1 from public.matiere where id = v_mat), 'suppression de matière sans effet';
  assert t.fails(format('update public.programmation_matiere set statut=%L where id=%L','RETIREE', v_pm)) is not null, 'update direct de programmation refusé';

  -- Configuration
  perform t.as_user('coord');
  update public.configuration_systeme set politique_hors_ligne='AUTORISEE';
  assert (select politique_hors_ligne from public.configuration_systeme) = 'INTERDITE', 'coordonnateur : configuration non modifiable';
  perform t.as_user('admin1');
  update public.configuration_systeme set politique_hors_ligne='AUTORISEE', domaine_institutionnel=' SaintJeanIngenieur.ORG ';
  assert (select domaine_institutionnel from public.configuration_systeme) = 'saintjeaningenieur.org', 'domaine normalisé';
  assert (select modifie_par from public.configuration_systeme) = t.uid('admin1'), 'auteur de la modification conservé';
  assert t.fails($f$update public.configuration_systeme set domaine_institutionnel='a@b.com'$f$) like 'Domaine institutionnel invalide%', 'domaine invalide refusé';
  assert t.fails('delete from public.configuration_systeme') is null and t.n('select 1 from public.configuration_systeme') = 1, 'configuration jamais supprimée';
  assert t.fails($f$insert into public.configuration_systeme(id,domaine_institutionnel) values (gen_random_uuid(),'autre.com')$f$) is not null, 'singleton';

  -- Audit
  perform t.as_user('admin1');
  assert (select count(*) from public.journal_audit where type_action='MODIFICATION_CONFIG') >= 1, 'audit config';
  assert (select count(*) from public.journal_audit where type_action in ('CREATION_ANNEE_ACADEMIQUE','CREATION_SEMESTRE','CREATION_MATIERE','CREATION_PROGRAMMATION_MATIERE','RETRAIT_PROGRAMMATION_MATIERE')) >= 5, 'audit référentiel';
  perform t.as_pg();
end $$;
select 'D2 OK' as resultat;
rollback;
