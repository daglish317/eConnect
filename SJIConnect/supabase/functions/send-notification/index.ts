// Edge Function : envoi des notifications push via FCM HTTP v1.
// Secrets requis (à définir via `supabase secrets set`, jamais dans le code) :
//   FCM_SERVICE_ACCOUNT_JSON
//   SUPABASE_URL (fourni automatiquement)
//   SUPABASE_SERVICE_ROLE_KEY (fourni automatiquement)
//
// Appelée par un trigger DB (pg_net) ou un job planifié.
// Ne JAMAIS exposer la clé service_role ni le service account côté mobile.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FCM_SERVICE_ACCOUNT_JSON = Deno.env.get("FCM_SERVICE_ACCOUNT_JSON")!;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// --- Obtention d'un access token OAuth2 pour FCM HTTP v1 ---
// (implémentation à compléter : signer un JWT avec le service account,
//  l'échanger contre un access token Google, avec cache en mémoire.)
async function getFcmAccessToken(): Promise<string> {
  // TODO: implémenter la signature JWT (RS256) + échange OAuth2
  throw new Error("getFcmAccessToken: à implémenter");
}

// --- Envoi d'un message FCM HTTP v1 ---
async function sendFcmMessage(
  token: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const accessToken = await getFcmAccessToken();
  const projectId = JSON.parse(FCM_SERVICE_ACCOUNT_JSON).project_id;

  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          data,
        },
      }),
    }
  );

  if (!res.ok) {
    return { ok: false, error: await res.text() };
  }
  const json = await res.json();
  return { ok: true, messageId: json.name };
}

// --- Handler principal ---
Deno.serve(async (_req) => {
  try {
    // 1) Récupérer les notifications à envoyer
    const { data: rows, error } = await supabase.rpc("notifications_a_envoyer");
    if (error) throw error;

    if (!rows || rows.length === 0) {
      return new Response(JSON.stringify({ ok: true, sent: 0 }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // 2) Envoyer chaque notification sur chaque jeton
    // (ici simplifié : 1 notification = 1 ligne par jeton)
    let sent = 0;
    for (const row of rows) {
      const result = await sendFcmMessage(
        row.token,
        "SJI Connect",
        row.contenu,
        { notification_id: row.notification_id, type: row.type }
      );

      // 3) Tracer dans envoi_notification
      await supabase.from("envoi_notification").insert({
        notification_id: row.notification_id,
        jeton_appareil_id: row.jeton_id,
        statut_envoi: result.ok ? "REUSSI" : "ECHEC",
        date_envoi_reussie: result.ok ? new Date().toISOString() : null,
        fcm_message_id: result.messageId ?? null,
        message_erreur: result.error ?? null,
      });

      if (result.ok) sent++;
    }

    // 4) Marquer les notifications traitées
    const notificationIds = [...new Set(rows.map((r) => r.notification_id))];
    for (const id of notificationIds) {
      await supabase.rpc("marquer_notification_envoyee", {
        p_notification_id: id,
        p_statut: "REUSSI",
      });
    }

    return new Response(JSON.stringify({ ok: true, sent }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});