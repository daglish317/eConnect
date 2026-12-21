\set ON_ERROR_STOP on
begin;
select t.seed();
-- Jeu minimal : notifications créées directement (service role)
do $$
declare v_notif1 uuid; v_notif2 uuid; v_j1 uuid; v_j2 uuid; v_etu1 uuid := t.uid('etu1'); v_etu2 uuid := t.uid('etu2'); v_statut public.statut_envoi_notification; i int; v_n int;
begin
  perform t.as_pg();
  insert into public.notification(destinataire_id, type, titre, contenu) values (v_etu1, 'AUTRE', 't', 'c1') returning id into v_notif1;
  insert into public.notification(destinataire_id, type, titre, contenu) values (v_etu2, 'AUTRE', 't', 'c2') returning id into v_notif2;
  insert into public.jeton_appareil(utilisateur_id, token, plateforme) values (v_etu1, repeat('1',30), 'ANDROID') returning id into v_j1;
  insert into public.jeton_appareil(utilisateur_id, token, plateforme) values (v_etu2, repeat('2',30), 'ANDROID') returning id into v_j2;

  -- Droits : seul service_role
  perform t.as_user('admin1');
  assert t.fails('select * from public.notifications_a_envoyer()') is not null, 'authenticated : worker FCM interdit';
  perform t.as_anon();
  assert t.fails('select * from public.notifications_a_envoyer()') is not null, 'anon : worker FCM interdit';
  perform t.as_service();
  select count(*) into v_n from public.notifications_a_envoyer();
  assert v_n = 2, 'deux (notification, jeton) à envoyer';

  -- Préférence push respectée (UC-E-20)
  perform t.as_pg();
  update public.utilisateur set preference_push = false where id = v_etu2;
  perform t.as_service();
  assert (select count(*) from public.notifications_a_envoyer()) = 1, 'préférence push respectée';
  perform t.as_pg();
  update public.utilisateur set preference_push = true where id = v_etu2;

  -- Tentatives : échec -> reste en attente jusqu'à épuisement, puis ECHEC
  perform t.as_service();
  for i in 1..3 loop
    insert into public.envoi_notification(notification_id, jeton_appareil_id, statut_envoi, message_erreur, tentative_numero)
      values (v_notif1, v_j1, 'ECHEC', 'timeout', i);
    v_statut := public.consolider_statut_envoi(v_notif1, 3);
    assert v_statut = case when i < 3 then 'EN_ATTENTE' else 'ECHEC' end::public.statut_envoi_notification, format('tentative %s -> %s', i, v_statut);
  end loop;
  assert not exists (select 1 from public.notifications_a_envoyer() where notification_id = v_notif1), 'tentatives épuisées : plus sélectionnée';

  -- Succès sur l'autre notification
  insert into public.envoi_notification(notification_id, jeton_appareil_id, statut_envoi, date_envoi_reussie, fcm_message_id)
    values (v_notif2, v_j2, 'REUSSI', now(), 'projects/x/messages/1');
  assert public.consolider_statut_envoi(v_notif2, 3) = 'REUSSI', 'succès consolidé';
  assert (select date_envoi from public.notification where id = v_notif2) is not null, 'date d''envoi posée';
  assert t.fails($f$insert into public.envoi_notification(notification_id, statut_envoi) select id, 'REUSSI' from public.notification limit 1$f$) is not null, 'cohérence REUSSI ⇒ date';

  -- Jeton invalide supprimé : plus aucun jeton à essayer => ECHEC
  perform t.as_pg();
  insert into public.notification(destinataire_id, type, titre, contenu) values (v_etu1, 'AUTRE', 't', 'c3') returning id into v_notif1;
  delete from public.jeton_appareil where id = v_j1;
  perform t.as_service();
  assert public.consolider_statut_envoi(v_notif1, 3) = 'ECHEC', 'aucun jeton valide : ECHEC';

  -- Envoi visible de l'admin uniquement
  perform t.as_user('admin1');
  assert t.n('select 1 from public.envoi_notification') >= 4, 'admin : suivi des envois';
  perform t.as_user('etu1');
  assert t.n('select 1 from public.envoi_notification') = 0, 'étudiant : pas de suivi des envois';
  perform t.as_pg();
end $$;
select 'D4 FCM OK' as resultat;
rollback;
