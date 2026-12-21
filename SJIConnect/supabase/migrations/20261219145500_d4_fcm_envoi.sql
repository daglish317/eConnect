-- D4 — Envoi push FCM : sélection, suivi des tentatives, consolidation du statut.
-- RG-13 : une notification enregistrée en base n'est PAS considérée comme envoyée ;
--         chaque tentative est tracée dans envoi_notification.
-- Remplace les fonctions initiales qui marquaient toute notification « REUSSI » sans tenir
-- compte du résultat FCM, ignoraient la préférence de l'utilisateur (UC-E-20) et ne
-- bornaient pas les tentatives.

drop function if exists public.notifications_a_envoyer();

create or replace function public.notifications_a_envoyer(p_max_tentatives integer default 3)
returns table (
  notification_id uuid,
  destinataire_id uuid,
  jeton_id uuid,
  token text,
  plateforme public.plateforme_appareil,
  titre text,
  contenu text,
  type public.type_notification,
  tentative_numero integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    n.id, n.destinataire_id, j.id, j.token, j.plateforme, n.titre, n.contenu, n.type,
    (select count(*) from public.envoi_notification e
       where e.notification_id = n.id and e.jeton_appareil_id = j.id)::integer + 1
  from public.notification n
  join public.utilisateur u on u.id = n.destinataire_id and u.statut = 'ACTIF' and u.preference_push
  join public.jeton_appareil j on j.utilisateur_id = n.destinataire_id
  where n.statut_envoi = 'EN_ATTENTE'
    and n.date_creation > now() - interval '7 days'
    and not exists (
      select 1 from public.envoi_notification e
      where e.notification_id = n.id and e.jeton_appareil_id = j.id and e.statut_envoi = 'REUSSI')
    and (select count(*) from public.envoi_notification e
         where e.notification_id = n.id and e.jeton_appareil_id = j.id) < p_max_tentatives
  order by n.date_creation, n.id
  limit 200;
$$;
revoke all on function public.notifications_a_envoyer(integer) from public, anon, authenticated;
grant execute on function public.notifications_a_envoyer(integer) to service_role;

-- Statut global d'une notification, calculé à partir de ses tentatives :
--   REUSSI  : au moins un appareil a accepté la requête FCM (≠ affichage garanti) ;
--   ECHEC   : plus aucun jeton à essayer (tentatives épuisées ou jetons invalides supprimés) ;
--   EN_ATTENTE sinon.
create or replace function public.consolider_statut_envoi(
  p_notification_id uuid,
  p_max_tentatives integer default 3
)
returns public.statut_envoi_notification
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dest uuid;
  v_succes timestamptz;
  v_restants integer;
  v_statut public.statut_envoi_notification;
begin
  select destinataire_id into v_dest from public.notification where id = p_notification_id;
  if not found then
    raise exception 'Notification introuvable';
  end if;
  select max(date_envoi_reussie) into v_succes
    from public.envoi_notification where notification_id = p_notification_id and statut_envoi = 'REUSSI';
  if v_succes is not null then
    v_statut := 'REUSSI';
  else
    select count(*) into v_restants
    from public.jeton_appareil j
    where j.utilisateur_id = v_dest
      and (select count(*) from public.envoi_notification e
           where e.notification_id = p_notification_id and e.jeton_appareil_id = j.id) < p_max_tentatives;
    v_statut := case when v_restants = 0 then 'ECHEC' else 'EN_ATTENTE' end;
  end if;
  update public.notification
     set statut_envoi = v_statut,
         date_envoi = case when v_statut = 'REUSSI' then v_succes else date_envoi end
   where id = p_notification_id and statut_envoi is distinct from v_statut;
  return v_statut;
end;
$$;
revoke all on function public.consolider_statut_envoi(uuid, integer) from public, anon, authenticated;
grant execute on function public.consolider_statut_envoi(uuid, integer) to service_role;

revoke all on function public.marquer_notification_envoyee(uuid, public.statut_envoi_notification, timestamptz) from public, anon, authenticated;

-- Déclenchement automatique (optionnel) : appelle l'Edge Function `send-notification` via pg_net
-- si l'extension et les secrets Vault (sji_edge_url, sji_edge_key) sont configurés.
-- Sans configuration, la fonction ne fait rien : l'envoi peut aussi être planifié (pg_cron / webhook).
-- Ne bloque jamais l'insertion d'une notification.
create or replace function public.declencher_envoi_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_key text;
begin
  begin
    execute 'select decrypted_secret from vault.decrypted_secrets where name = ''sji_edge_url''' into v_url;
    execute 'select decrypted_secret from vault.decrypted_secrets where name = ''sji_edge_key''' into v_key;
    if v_url is not null and v_key is not null then
      execute 'select net.http_post(url := $1, headers := jsonb_build_object(''Content-Type'', ''application/json'', ''Authorization'', ''Bearer '' || $2), body := ''{}''::jsonb)'
        using v_url, v_key;
    end if;
  exception when others then
    null; -- l'envoi sera repris par le prochain déclenchement
  end;
  return null;
end;
$$;
revoke all on function public.declencher_envoi_push() from public, anon, authenticated;

drop trigger if exists trg_notification_declencher_envoi on public.notification;
create trigger trg_notification_declencher_envoi
  after insert on public.notification
  for each statement execute function public.declencher_envoi_push();
