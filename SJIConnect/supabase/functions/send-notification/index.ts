// Edge Function : envoi des notifications push via FCM HTTP v1 (D4).
//
// Secrets requis (jamais dans Git ni dans EXPO_PUBLIC_*) :
//   supabase secrets set FCM_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
//   (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY sont fournis par Supabase)
//
// Appel : POST avec `Authorization: Bearer <service_role>` (trigger pg_net, cron ou webhook).
// RG-13 : chaque tentative est tracée dans envoi_notification ; « requête acceptée par FCM »
// ne garantit pas l'affichage sur l'appareil.
import { adminClient, isServiceRoleCall } from "../_shared/clients.ts";
import { corsHeaders, json } from "../_shared/http.ts";

const MAX_TENTATIVES = 3;
const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";

type ServiceAccount = { project_id: string; client_email: string; private_key: string; token_uri?: string };

let cachedToken: { value: string; expiresAt: number } | null = null;

function loadServiceAccount(): ServiceAccount {
  const raw = Deno.env.get("FCM_SERVICE_ACCOUNT_JSON");
  if (!raw) throw new Error("Secret FCM_SERVICE_ACCOUNT_JSON non défini");
  return JSON.parse(raw) as ServiceAccount;
}

const b64url = (data: ArrayBuffer | string): string => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

function pemToDer(pem: string): ArrayBuffer {
  const body = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const bin = atob(body);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** Jeton OAuth2 Google : JWT RS256 signé avec le compte de service, échangé puis mis en cache. */
async function getFcmAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - 60 > now) return cachedToken.value;

  const tokenUri = sa.token_uri ?? "https://oauth2.googleapis.com/token";
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: sa.client_email, scope: FCM_SCOPE, aud: tokenUri, iat: now, exp: now + 3600 }),
  );
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claims}`));
  const assertion = `${header}.${claims}.${b64url(signature)}`;

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  if (!res.ok) throw new Error(`Échange OAuth2 refusé (${res.status}) : ${await res.text()}`);
  const body = await res.json();
  cachedToken = { value: body.access_token, expiresAt: now + Number(body.expires_in ?? 3600) };
  return cachedToken.value;
}

type FcmResult = { ok: boolean; messageId?: string; error?: string; tokenInvalid?: boolean; raw?: string };

function isAuthorizedWorkerCall(req: Request): boolean {
  if (isServiceRoleCall(req)) return true;
  const triggerSecret = Deno.env.get("FCM_TRIGGER_SECRET");
  return Boolean(triggerSecret && req.headers.get("Authorization") === `Bearer ${triggerSecret}`);
}

async function sendFcmMessage(
  sa: ServiceAccount,
  token: string,
  title: string,
  body: string,
  data: Record<string, string>,
): Promise<FcmResult> {
  const accessToken = await getFcmAccessToken(sa);
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token,
        notification: { title, body },
        data,
        android: { priority: "HIGH", notification: { channel_id: "resultats" } },
      },
    }),
  });
  const raw = await res.text();
  if (res.ok) {
    let messageId: string | undefined;
    try { messageId = JSON.parse(raw).name; } catch { /* réponse non JSON : ignorée */ }
    return { ok: true, messageId, raw };
  }
  // Jeton définitivement invalide : UNREGISTERED / INVALID_ARGUMENT portant sur le jeton.
  const tokenInvalid = res.status === 404 || /UNREGISTERED|registration-token-not-registered/i.test(raw) ||
    (res.status === 400 && /INVALID_ARGUMENT/i.test(raw) && /token/i.test(raw));
  return { ok: false, error: `FCM ${res.status}`, tokenInvalid, raw };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!isAuthorizedWorkerCall(req)) return json({ ok: false, error: "Accès refusé" }, 403);

  const supabase = adminClient();
  try {
    const sa = loadServiceAccount();
    const body = await req.json().catch(() => ({})) as { diagnostic?: boolean };
    if (body.diagnostic) {
      await getFcmAccessToken(sa);
      return json({ ok: true, diagnostic: "credentials_valid", project_id: sa.project_id });
    }
    const { data: rows, error } = await supabase.rpc("notifications_a_envoyer", { p_max_tentatives: MAX_TENTATIVES });
    if (error) throw error;
    if (!rows || rows.length === 0) return json({ ok: true, traitees: 0, reussies: 0, echecs: 0, jetonsSupprimes: 0 });

    let reussies = 0, echecs = 0, jetonsSupprimes = 0;
    const notifications = new Set<string>();

    for (const row of rows) {
      notifications.add(row.notification_id);
      let result: FcmResult;
      try {
        result = await sendFcmMessage(sa, row.token, row.titre, row.contenu, {
          notification_id: String(row.notification_id),
          type: String(row.type),
        });
      } catch (e) {
        result = { ok: false, error: String(e instanceof Error ? e.message : e) };
      }

      // RG-13 : chaque tentative est enregistrée, avec son résultat.
      await supabase.from("envoi_notification").insert({
        notification_id: row.notification_id,
        jeton_appareil_id: row.jeton_id,
        statut_envoi: result.ok ? "REUSSI" : "ECHEC",
        date_envoi_reussie: result.ok ? new Date().toISOString() : null,
        tentative_numero: row.tentative_numero,
        fcm_message_id: result.messageId ?? null,
        message_erreur: result.ok ? null : (result.error ?? "Erreur inconnue"),
        reponse_fcm: result.raw ? result.raw.slice(0, 2000) : null,
      });

      if (result.ok) {
        reussies++;
      } else {
        echecs++;
        if (result.tokenInvalid) {
          await supabase.from("jeton_appareil").delete().eq("id", row.jeton_id);
          jetonsSupprimes++;
        }
      }
    }

    for (const id of notifications) {
      await supabase.rpc("consolider_statut_envoi", { p_notification_id: id, p_max_tentatives: MAX_TENTATIVES });
    }
    return json({ ok: true, traitees: notifications.size, reussies, echecs, jetonsSupprimes });
  } catch (e) {
    return json({ ok: false, error: String(e instanceof Error ? e.message : e) }, 500);
  }
});
