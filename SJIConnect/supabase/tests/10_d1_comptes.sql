\set ON_ERROR_STOP on
begin;
select t.seed();
do $$
begin
  -- RG-05 : le dernier administrateur actif ne peut pas être désactivé
  perform t.as_user('admin1');
  update public.utilisateur set statut='DESACTIVE' where id = t.uid('admin2');       -- 2 admins : autorisé
  assert t.fails(format('update public.utilisateur set statut=%L where id=%L','DESACTIVE', t.uid('admin1'))) like 'RG-05%',
    'RG-05 : désactivation du dernier admin doit échouer';
  assert t.fails(format('delete from public.utilisateur where id=%L', t.uid('admin1'))) is not null, 'suppression dernier admin';
  update public.utilisateur set statut='ACTIF' where id = t.uid('admin2');
  update public.utilisateur set statut='DESACTIVE' where id = t.uid('admin1');       -- admin2 actif : autorisé
  perform t.as_pg();
  update public.utilisateur set statut='ACTIF' where id = t.uid('admin1');

  -- RG-01 : un compte désactivé perd son rôle effectif
  update public.utilisateur set statut='DESACTIVE' where id = t.uid('etu2');
  perform t.as_user('etu2');
  assert public.current_user_role() is null, 'compte désactivé : rôle effectif nul';
  assert t.n('select 1 from public.etudiant') = 0, 'compte désactivé : aucune donnée étudiant';
  perform t.as_pg();
  update public.utilisateur set statut='ACTIF' where id = t.uid('etu2');

  -- RG-06 : pas d'admin créé par import
  insert into public.lot_import(type, role_cible, nom_fichier, chemin_fichier, auteur_id) values ('COMPTES','COORDONNATEUR','f.csv','x/f.csv', t.uid('admin1'));
  assert t.fails(format($f$insert into public.lot_import(type, role_cible, nom_fichier, chemin_fichier, auteur_id) values ('COMPTES','ADMINISTRATEUR','f.csv','x/f.csv', %L)$f$, t.uid('admin1'))) is not null,
    'RG-06 : lot de comptes administrateurs refusé';
  assert t.fails(format($f$insert into public.utilisateur(email,nom,role,lot_creation_id) values ('x@saintjeaningenieur.org','x','ADMINISTRATEUR',(select id from public.lot_import limit 1))$f$)) like 'RG-06%',
    'RG-06 : compte admin rattaché à un import refusé';

  -- Domaine institutionnel
  assert t.fails($f$insert into public.utilisateur(email,nom,role) values ('x@gmail.com','x','ETUDIANT')$f$) like 'Email non institutionnel%', 'domaine refusé';
  -- Profil étudiant réservé au rôle ETUDIANT
  assert t.fails(format($f$insert into public.etudiant(matricule,programme,niveau,utilisateur_id) values ('ZZ1','a','b',%L)$f$, t.uid('coord'))) is not null, 'profil étudiant sur un coordonnateur refusé';

  -- Étudiant : ne voit que son profil / son compte
  perform t.as_user('etu1');
  assert t.n('select 1 from public.etudiant') = 1, 'étudiant : un seul profil visible';
  assert t.n('select 1 from public.utilisateur') = 1, 'étudiant : un seul compte visible';
  assert t.fails(format('update public.utilisateur set role=%L where id=%L','ADMINISTRATEUR', t.uid('etu1'))) is null
         and (select role from public.utilisateur where id = t.uid('etu1')) = 'ETUDIANT', 'étudiant ne peut pas changer son rôle';

  -- Mot de passe : levée du drapeau + audit
  perform t.as_pg();
  update public.utilisateur set doit_changer_mot_de_passe = true where id = t.uid('coord');
  perform t.as_user('coord');
  perform public.marquer_mot_de_passe_change();
  assert (select doit_changer_mot_de_passe from public.utilisateur where auth_user_id = (select auth_id from t.ids where name='coord')) = false, 'drapeau levé';

  -- Préférence push
  perform t.as_user('etu1');
  perform public.definir_preference_push(false);
  assert (select preference_push from public.utilisateur where id = t.uid('etu1')) = false, 'préférence push mise à jour';

  -- Jetons FCM : enregistrement, changement d'association, suppression
  perform public.enregistrer_jeton_appareil(repeat('a',30), 'ANDROID');
  assert t.n('select 1 from public.jeton_appareil') = 1, 'jeton enregistré';
  perform t.as_user('etu2');
  perform public.enregistrer_jeton_appareil(repeat('a',30), 'ANDROID');   -- même appareil, autre utilisateur
  assert t.n('select 1 from public.jeton_appareil') = 1, 'jeton réassocié à etu2';
  perform t.as_user('etu1');
  assert t.n('select 1 from public.jeton_appareil') = 0, 'etu1 ne voit plus le jeton';
  perform t.as_user('etu2');
  perform public.supprimer_jeton_appareil(repeat('a',30));
  assert t.n('select 1 from public.jeton_appareil') = 0, 'jeton supprimé à la déconnexion';

  -- anon : pas d'accès aux tables, ni aux fonctions sensibles
  perform t.as_anon();
  assert t.fails('select * from public.utilisateur') is not null, 'anon : lecture utilisateur refusée';
  assert t.fails('select * from public.notifications_a_envoyer()') is not null, 'anon : notifications_a_envoyer refusée';
  assert public.is_email_institutionnel('a@saintjeaningenieur.org'), 'anon : vérification du domaine autorisée';
  perform t.as_pg();
end $$;
select 'D1 OK' as resultat;
rollback;
