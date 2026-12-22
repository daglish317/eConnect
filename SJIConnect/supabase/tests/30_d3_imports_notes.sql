\set ON_ERROR_STOP on
begin;
select t.seed();
do $$
declare
  v_lot uuid; v_res jsonb; v_chemin text; v_note uuid; v_s1 uuid;
begin
  select id into v_s1 from public.semestre where type='S1';
  perform t.as_user('coord');
  v_chemin := t.uid('coord')::text || '/20261219_notes.csv';

  -- Moteur commun : chemin de stockage contrôlé, pas de lot « admin »
  assert t.fails($f$select public.creer_lot_import('NOTES', null, 'a.csv', 'autre/a.csv', 'CSV', 3)$f$) like 'Chemin de fichier invalide%', 'chemin de stockage imposé';
  assert t.fails(format($f$select public.creer_lot_import('COMPTES', 'COORDONNATEUR', 'a.csv', %L, 'CSV', 3)$f$, v_chemin)) like 'Accès refusé%', 'coordonnateur : import de comptes refusé';
  perform t.as_user('admin1');
  assert t.fails(format($f$select public.creer_lot_import('COMPTES', 'ADMINISTRATEUR', 'a.csv', %L, 'CSV', 3)$f$, t.uid('admin1')::text || '/a.csv')) like 'RG-06%', 'RG-06 : import d''administrateurs refusé';
  perform t.as_user('etu1');
  assert t.fails($f$select public.creer_lot_import('NOTES', null, 'a.csv', 'x/a.csv', 'CSV', 3)$f$) like 'Accès refusé%', 'étudiant : import refusé';

  perform t.as_user('coord');
  v_lot := public.creer_lot_import('NOTES', null, 'C:\tmp\notes.csv', v_chemin, 'CSV', 10);
  assert (select nom_fichier from public.lot_import where id = v_lot) = 'notes.csv', 'nom de fichier nettoyé';

  v_res := public.importer_lignes_notes(v_lot, $j$[
    {"numero_ligne":2,"matricule":"sji001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"s1","type_evaluation":"Contrôle continu","libelle_evaluation":"CC1","valeur":"14,5"},
    {"numero_ligne":3,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Examen final","valeur":"12"},
    {"numero_ligne":4,"matricule":"SJI002","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Examen final","valeur":"9.75"},
    {"numero_ligne":5,"matricule":"","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"X","valeur":"10"},
    {"numero_ligne":6,"matricule":"SJI999","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"X","valeur":"10"},
    {"numero_ligne":7,"matricule":"SJI001","code_matiere":"ZZZ000","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"X","valeur":"10"},
    {"numero_ligne":8,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Y","valeur":"25"},
    {"numero_ligne":9,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Y","valeur":"abc"},
    {"numero_ligne":10,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S3","type_evaluation":"EXAMEN","libelle_evaluation":"Y","valeur":"10"},
    {"numero_ligne":11,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"1999-2000","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"Y","valeur":"10"},
    {"numero_ligne":12,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"EXAMEN","libelle_evaluation":"examen FINAL","valeur":"10"},
    {"numero_ligne":13,"matricule":"SJI001","code_matiere":"MAT101","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"ORAL","libelle_evaluation":"Y","valeur":"10"},
    {"numero_ligne":14,"matricule":"SJI001","code_matiere":"MAT102","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"TP","libelle_evaluation":"TP1","valeur":"11"}
  ]$j$::jsonb);
  assert (v_res->>'reussies')::int = 4 and (v_res->>'erreurs')::int = 9, format('comptage import : %s', v_res);
  assert (select statut_traitement from public.lot_import where id=v_lot) = 'TERMINE_AVEC_ERREURS', 'statut de traitement';
  assert (select count(distinct motif) from public.ligne_erreur_import where lot_import_id=v_lot) = 8, 'motifs distincts : ' ||
    (select string_agg(distinct motif::text, ',') from public.ligne_erreur_import where lot_import_id=v_lot);
  assert (select motif from public.ligne_erreur_import where lot_import_id=v_lot and numero_ligne=12) = 'DOUBLON', 'doublon insensible à la casse';
  assert (select motif from public.ligne_erreur_import where lot_import_id=v_lot and numero_ligne=6) = 'MATRICULE_INCONNU', 'matricule inconnu';
  assert (select donnee_brute from public.ligne_erreur_import where lot_import_id=v_lot and numero_ligne=6) like '%***999%', 'RG-14 : matricule masqué';
  assert (select donnee_brute from public.ligne_erreur_import where lot_import_id=v_lot and numero_ligne=6) not like '%SJI999%', 'RG-14 : matricule non en clair';
  assert (select valeur from public.note where lot_import_id=v_lot and ligne_source=2) = 14.5, 'virgule décimale acceptée';
  assert (select statut from public.note where ligne_source=2) = 'BROUILLON', 'notes importées en brouillon';

  -- Brouillon invisible de l'étudiant
  perform t.as_user('etu1');
  assert t.n('select 1 from public.note') = 0, 'étudiant : aucune note en brouillon visible';
  assert t.n('select 1 from public.lot_import') = 0, 'étudiant : aucun lot visible';
  perform t.as_user('coord');

  -- Pas d'écriture directe contournant le cycle
  assert t.fails($f$insert into public.note(type_evaluation,libelle_evaluation,valeur,etudiant_id,programmation_matiere_id) select 'TP','h',1,e.id,pm.id from public.etudiant e, public.programmation_matiere pm limit 1$f$) is not null, 'insert direct de note refusé';
  assert t.fails($f$update public.note set statut='VALIDEE'$f$) is not null, 'changement de statut direct refusé';
  assert t.fails($f$update public.lot_import set statut_lot_import='VALIDE'$f$) is not null, 'changement de statut de lot direct refusé';

  -- Correction avant validation (UC-C-16)
  select id into v_note from public.note where ligne_source=3;
  update public.note set valeur = 13 where id = v_note;
  assert (select valeur from public.note where id=v_note) = 13, 'correction en brouillon';
  assert t.fails(format('update public.note set valeur = 21 where id=%L', v_note)) is not null, 'barème 0-20 respecté';

  -- Vérification puis validation (UC-C-17/18)
  assert t.fails(format('select public.valider_lot(%L)', v_lot)) like 'Le lot doit être en vérification%', 'validation sans vérification refusée';
  v_res := public.lancer_verification_lot(v_lot);
  assert (v_res->>'ok')::boolean, 'vérification OK';
  assert (select statut_lot_import from public.lot_import where id=v_lot) = 'EN_VERIFICATION', 'lot en vérification';
  assert (select count(*) from public.note where lot_import_id=v_lot and statut='EN_VERIFICATION') = 4, 'notes en vérification';
  v_res := public.valider_lot(v_lot);
  assert (v_res->>'ok')::boolean and (select statut_lot_import from public.lot_import where id=v_lot) = 'VALIDE', 'lot validé';
  assert (select count(*) from public.note where lot_import_id=v_lot and statut='VALIDEE') = 4, 'notes validées';

  -- Après validation mais avant publication : visibles du coordonnateur seulement (RG-03/RG-10)
  perform t.as_user('etu1');
  assert t.n('select 1 from public.note') = 0, 'notes validées non publiées invisibles de l''étudiant';
  perform t.as_user('coord');

  -- Rejet d'un lot (autre lot, brouillon)
  v_chemin := t.uid('coord')::text || '/2.csv';
  v_lot := public.creer_lot_import('NOTES', null, '2.csv', v_chemin, 'EXCEL', 1);
  perform public.importer_lignes_notes(v_lot, '[{"numero_ligne":2,"matricule":"SJI002","code_matiere":"MAT102","annee_academique":"2026-2027","semestre":"S1","type_evaluation":"TP","libelle_evaluation":"TP1","valeur":"15"}]'::jsonb);
  perform public.rejeter_lot(v_lot);
  assert (select statut_lot_import from public.lot_import where id=v_lot) = 'REJETE' and t.n(format('select 1 from public.note where lot_import_id=%L', v_lot)) = 0, 'lot rejeté, notes supprimées';

  -- Journal d'audit alimenté par D3
  perform t.as_user('coord');
  assert (select count(*) from public.journal_audit where type_action in ('IMPORT_NOTES','LANCEMENT_VERIFICATION','VALIDATION_NOTES','MODIFICATION_NOTE')) >= 4, 'historique visible du coordonnateur';
  assert t.n($q$select 1 from public.journal_audit where type_action not in ('IMPORT_NOTES','LANCEMENT_VERIFICATION','VALIDATION_NOTES','MODIFICATION_NOTE','PUBLICATION','RETRAIT_PUBLICATION','REPUBLICATION')$q$) = 0, 'périmètre d''historique du coordonnateur limité';
  perform t.as_pg();
end $$;
select 'D3 OK' as resultat;
rollback;
