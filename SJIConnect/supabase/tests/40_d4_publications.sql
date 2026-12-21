\set ON_ERROR_STOP on
begin;
select t.seed();
do $$
declare
  v_lot uuid; v_s1 uuid; v_pub uuid; v_pub2 uuid; v_note uuid; v_notif uuid; v_res jsonb; v_chemin text;
begin
  select id into v_s1 from public.semestre where type='S1';
  perform t.as_user('coord');
  v_chemin := t.uid('coord')::text || '/n.csv';
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'RG-10%aucune note validée%', 'RG-10 : publication sans note refusée';

  v_lot := public.creer_lot_import('NOTES', null, 'n.csv', v_chemin, 'CSV', 3);
  perform public.importer_lignes_notes(v_lot, $j$[
    {"numero_ligne":2,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Examen","valeur":"12"},
    {"numero_ligne":3,"matricule":"SJI002","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Examen","valeur":"16"}]$j$::jsonb);
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'RG-10%', 'RG-10 : notes en brouillon non publiables';
  perform public.lancer_verification_lot(v_lot);
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'RG-10%', 'RG-10 : notes en vérification non publiables';
  perform public.valider_lot(v_lot);

  -- Droits
  perform t.as_user('etu1');
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'Accès refusé%', 'étudiant : publication refusée';
  perform t.as_user('admin1');
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'Accès refusé%', 'admin : publication refusée';
  assert t.fails(format($f$insert into public.publication(semestre_id, auteur_id) values (%L, %L)$f$, v_s1, t.uid('admin1'))) is not null, 'insert direct de publication refusé';

  -- Publication
  perform t.as_user('coord');
  v_pub := public.publier_semestre(v_s1);
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'RG-09%', 'RG-09 : une seule publication active';
  perform t.as_pg();
  assert (select count(*) from public.notification where publication_id = v_pub and type='PUBLICATION_RESULTATS') = 2, 'une notification par étudiant concerné';
  assert (select statut_envoi from public.notification where publication_id = v_pub limit 1) = 'EN_ATTENTE', 'RG-13 : enregistrée ≠ envoyée';

  -- Étudiants : voient leurs notes publiées, pas celles des autres
  perform t.as_user('etu1');
  assert t.n('select 1 from public.note') = 1, 'etu1 : une seule note visible';
  assert (select valeur from public.note) = 12, 'etu1 : sa propre note';
  assert t.n('select 1 from public.publication') = 1, 'etu1 : publication visible';
  assert t.n('select 1 from public.notification') = 1, 'etu1 : sa notification';
  assert t.fails($f$update public.note set valeur = 20$f$) is not null or (select valeur from public.note) = 12, 'étudiant : note non modifiable';
  assert t.n('select 1 from public.journal_audit') = 0, 'étudiant : pas d''accès au journal';

  -- Notification : lecture et garde de colonnes
  select id into v_notif from public.notification;
  assert t.fails(format($f$update public.notification set contenu='piraté' where id=%L$f$, v_notif)) is not null, 'contenu non modifiable (privilège de colonne)';
  assert t.fails(format($f$update public.notification set statut_envoi='REUSSI' where id=%L$f$, v_notif)) is not null, 'statut_envoi non modifiable par l''étudiant';
  update public.notification set est_lue = true where id = v_notif;
  assert (select date_lecture from public.notification where id=v_notif) is not null, 'date de lecture posée automatiquement';
  assert t.fails(format('update public.notification set est_lue=false where id=%L', v_notif)) is not null, 'non-lue interdit';
  assert t.fails(format('delete from public.notification where id=%L', v_notif)) is not null or t.n('select 1 from public.notification') = 1, 'suppression sans effet';
  perform t.as_user('etu2');
  assert t.n('select 1 from public.notification') = 1 and (select destinataire_id from public.notification) = t.uid('etu2'), 'etu2 : seulement sa notification';

  -- Correction impossible tant que la publication est active (UC-C-21)
  perform t.as_user('coord');
  select id into v_note from public.note where etudiant_id = (select id from public.etudiant where matricule='SJI001');
  assert t.fails(format('update public.note set valeur=15 where id=%L', v_note)) like 'Retirez d''abord la publication%', 'note publiée non modifiable';

  -- Retrait → notification, notes invisibles
  perform public.retirer_publication(v_pub, 'Erreur de saisie');
  perform t.as_pg();
  assert (select count(*) from public.notification where type='RETRAIT_PUBLICATION') = 2, 'notification de retrait';
  assert (select retire_par from public.publication where id=v_pub) = t.uid('coord'), 'auteur du retrait';
  perform t.as_user('etu1');
  assert t.n('select 1 from public.note') = 0, 'notes invisibles après retrait';
  perform t.as_user('coord');
  assert t.fails(format($f$update public.publication set statut='ACTIVE' where id=%L$f$, v_pub)) is not null, 'publication retirée non réactivable';

  -- Correction : la note repasse en vérification, la republication est bloquée jusqu'à validation
  update public.note set valeur = 15 where id = v_note;
  assert (select statut from public.note where id=v_note) = 'EN_VERIFICATION', 'correction → EN_VERIFICATION';
  assert t.fails(format('select public.publier_semestre(%L)', v_s1)) like 'RG-10%', 'republication bloquée tant que la correction n''est pas validée';
  v_res := public.valider_corrections_semestre(v_s1);
  assert (v_res->>'ok')::boolean and (v_res->>'notes')::int = 1, 'correction validée';
  v_pub2 := public.publier_semestre(v_s1);
  assert v_pub2 <> v_pub, 'republication = nouvel enregistrement';
  assert (select count(*) from public.publication where semestre_id=v_s1) = 2, 'historique des publications conservé';
  assert (select count(*) from public.journal_audit where type_action in ('PUBLICATION','RETRAIT_PUBLICATION','REPUBLICATION','MODIFICATION_NOTE')) = 4, 'audit publication/retrait/republication/correction : ' || (select count(*) from public.journal_audit);
  perform t.as_pg();
  assert (select count(*) from public.notification where publication_id = v_pub2 and titre = 'Résultats republiés') = 2, 'notification de republication';

  -- Journal : lecture admin ; append-only
  perform t.as_user('admin1');
  assert t.n('select 1 from public.journal_audit') >= 5, 'admin : consultation globale';
  assert t.fails('update public.journal_audit set niveau=''INFO''') is not null, 'journal : UPDATE refusé (admin)';
  assert t.fails('delete from public.journal_audit') is not null, 'journal : DELETE refusé (admin)';
  assert t.fails($f$insert into public.journal_audit(type_action) values ('AUTRE')$f$) is not null, 'journal : INSERT direct refusé';
  assert t.fails($f$select public.log_audit('AUTRE')$f$) is not null, 'log_audit non appelable par l''application';
  perform t.as_pg();
  assert t.fails('update public.journal_audit set niveau=''INFO''') like '%en ajout seul%', 'RG-12 : même le propriétaire ne modifie pas le journal';
  assert t.fails('truncate public.journal_audit') like '%en ajout seul%', 'RG-12 : truncate bloqué';
  assert not exists (select 1 from information_schema.columns where table_name='journal_audit' and column_name='adresse_ip'), 'RG-17 : aucune adresse IP';

  -- Journalisation des événements de session (UC-A-13)
  perform t.as_user('etu1');
  perform public.journaliser_evenement('CONNEXION');
  assert t.fails($f$select public.journaliser_evenement('PUBLICATION')$f$) is not null, 'type d''événement non autorisé';
  assert t.fails($f$select public.journaliser_evenement('IMPORT_COMPTES')$f$) is not null, 'IMPORT_COMPTES réservé à l''admin';
  perform t.as_pg();
end $$;
select 'D4 publications OK' as resultat;
rollback;
