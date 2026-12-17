-- D4 — Préparation de l'intégration FCM
-- Cette migration ne crée aucune table ni fonction SQL : elle documente
-- l'architecture et prépare le déclenchement serveur.
--
-- Flux prévu (à implémenter dans une étape ultérieure) :
--   1. Un trigger AFTER INSERT ON public.notification déclenche un appel
--      à l'Edge Function `send-notification` (via pg_net ou un job).
--   2. L'Edge Function lit notification + jeton_appareil du destinataire,
--      appelle FCM HTTP v1 avec le service account stocké en secret
--      Supabase (FCM_SERVICE_ACCOUNT_JSON), et écrit un envoi_notification
--      par jeton (EN_ATTENTE -> REUSSI/ECHEC).
--   3. L'application mobile ne fait qu'enregistrer/supprimer son
--      jeton_appareil, lire ses notification (RLS) et mettre à jour
--      est_lue/date_lecture.
--
-- Secrets (à définir via `supabase secrets set`, jamais dans le code) :
--   FCM_SERVICE_ACCOUNT_JSON
--   (SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis
--    automatiquement aux Edge Functions par Supabase.)
--
-- Aucun secret ne doit apparaître dans EXPO_PUBLIC_* ni dans Git.

-- Retourne les notifications en attente d'envoi, avec les jetons
-- des destinataires. Utilisée par l'Edge Function send-notification
-- (appel via service_role uniquement).
create or replace function public.notifications_a_envoyer()
returns table (
  notification_id uuid,
  destinataire_id uuid,
  jeton_id uuid,
  token text,
  plateforme public.plateforme_appareil,
  contenu text,
  type public.type_notification
)
language sql
stable
security definer
set search_path = public
as $$
  select
    n.id,
    n.destinataire_id,
    j.id,
    j.token,
    j.plateforme,
    n.contenu,
    n.type
  from public.notification n
  join public.jeton_appareil j on j.utilisateur_id = n.destinataire_id
  where n.statut_envoi = 'EN_ATTENTE'
  order by n.date_creation
  limit 100;
$$;

revoke all on function public.notifications_a_envoyer() from public, authenticated;
grant execute on function public.notifications_a_envoyer() to service_role;

create or replace function public.marquer_notification_envoyee(
  p_notification_id uuid,
  p_statut public.statut_envoi_notification,
  p_date_envoi timestamptz default now()
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.notification
  set statut_envoi = p_statut,
      date_envoi = p_date_envoi
  where id = p_notification_id;
$$;

revoke all on function public.marquer_notification_envoyee(uuid, public.statut_envoi_notification, timestamptz) from public, authenticated;
grant execute on function public.marquer_notification_envoyee(uuid, public.statut_envoi_notification, timestamptz) to service_role;