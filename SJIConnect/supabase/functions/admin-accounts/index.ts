// Edge Function : gestion des comptes (D1) — opérations nécessitant l'API Auth admin.
//   create_account    UC-A-04 / UC-A-05
//   update_account    UC-A-06
//   set_status        UC-A-07
//   reset_password    UC-A-15 (RG-04 : changement obligatoire ensuite)
//   import_accounts   UC-A-12 (moteur d'import commun de D3 ; RG-06 : jamais d'administrateur)
//
// Les écritures en base passent par le client de l'APPELANT (RLS, triggers de règles métier et
// d'audit appliqués). Le client service_role n'est utilisé que pour l'API Auth admin.
// Le mot de passe n'est jamais stocké dans public.* : seul un mot de passe temporaire est renvoyé
// une fois à l'administrateur.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { adminClient, userClient } from "../_shared/clients.ts";
import { corsHeaders, HttpError, json } from "../_shared/http.ts";

type Role = "ETUDIANT" | "COORDONNATEUR" | "ADMINISTRATEUR";
type Ligne = {
  numero_ligne?: number; email?: string; nom?: string; matricule?: string; programme?: string; niveau?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function motDePasseTemporaire(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(14));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("") + "!7";
}

class EchecEnvoiIdentifiants extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EchecEnvoiIdentifiants";
  }
}

function echapperHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

async function envoyerIdentifiants(email: string, nom: string, motDePasse: string): Promise<void> {
  const apiKey = Deno.env.get("BREVO_API_KEY");
  const senderEmail = Deno.env.get("BREVO_SENDER_EMAIL");
  const senderName = Deno.env.get("BREVO_SENDER_NAME");
  if (!apiKey || !senderEmail || !senderName) throw new EchecEnvoiIdentifiants("L'envoi des e-mails n'est pas configuré. Contactez l'administrateur technique.");

  const safeName = echapperHtml(nom);
  const safePassword = echapperHtml(motDePasse);
  let response: Response;
  try {
    response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email, name: nom }],
        subject: "Vos identifiants SJIConnect",
        textContent: `Bonjour ${nom},\n\nVotre compte SJIConnect a été créé.\nE-mail : ${email}\nMot de passe temporaire : ${motDePasse}\n\nVous devrez choisir un nouveau mot de passe lors de votre première connexion.`,
        htmlContent: `<p>Bonjour ${safeName},</p><p>Votre compte SJIConnect a été créé.</p><p><strong>E-mail :</strong> ${echapperHtml(email)}<br><strong>Mot de passe temporaire :</strong> ${safePassword}</p><p>Vous devrez choisir un nouveau mot de passe lors de votre première connexion.</p>`,
      }),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 240) : "Erreur réseau inconnue";
    console.error(`[admin-accounts] Appel Brevo impossible: ${reason}`);
    throw new EchecEnvoiIdentifiants("Brevo est injoignable. Le compte n'a pas été créé ; vérifiez la connexion puis réessayez.");
  }
  if (!response.ok) {
    const responseBody = await response.text();
    let providerCode = "";
    let providerMessage = "";
    try {
      const payload = JSON.parse(responseBody) as { code?: unknown; message?: unknown };
      providerCode = typeof payload.code === "string" ? payload.code : "";
      providerMessage = typeof payload.message === "string" ? payload.message : "";
    } catch {
      providerMessage = response.statusText;
    }
    const diagnostic = `${providerCode} ${providerMessage}`
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[adresse masquée]")
      .replace(/xkeysib-[A-Za-z0-9]+/gi, "[clé masquée]")
      .slice(0, 300)
      .trim();
    console.error(`[admin-accounts] Brevo refuse l'envoi (HTTP ${response.status}): ${diagnostic || "aucun détail fourni"}`);
    if (response.status === 403 || providerCode === "permission_denied") {
      throw new EchecEnvoiIdentifiants("La clé Brevo n'est pas autorisée à envoyer des e-mails transactionnels. Créez une clé API avec la permission transactional.email, puis remplacez BREVO_API_KEY dans les secrets Supabase.");
    }
    throw new EchecEnvoiIdentifiants(`Brevo a refusé l'envoi (HTTP ${response.status}). Vérifiez le statut de l'expéditeur et la clé API.`);
  }
}

function verifierConfigurationEmail(): void {
  if (!Deno.env.get("BREVO_API_KEY") || !Deno.env.get("BREVO_SENDER_EMAIL") || !Deno.env.get("BREVO_SENDER_NAME")) {
    throw new HttpError(503, "L'envoi des e-mails n'est pas configuré. Contactez l'administrateur technique.");
  }
}

async function exigerAdministrateur(db: SupabaseClient): Promise<string> {
  const { data: role, error } = await db.rpc("current_user_role");
  if (error) throw new HttpError(401, "Session invalide");
  if (role !== "ADMINISTRATEUR") throw new HttpError(403, "Accès réservé à l'administrateur");
  const { data: id } = await db.rpc("current_utilisateur_id");
  return id as string;
}

async function utilisateurAuthId(db: SupabaseClient, utilisateurId: string) {
  const { data, error } = await db.from("utilisateur").select("id, auth_user_id, email, nom, role").eq("id", utilisateurId).single();
  if (error || !data) throw new HttpError(404, "Compte introuvable");
  return data as { id: string; auth_user_id: string | null; email: string; nom: string; role: Role };
}

type Creation = {
  email: string; nom: string; role: Role; matricule?: string; programme?: string; niveau?: string;
  lotCreationId?: string | null; createdBy: string;
};

/** Crée l'utilisateur Auth, la ligne utilisateur et, pour un étudiant, son profil — avec compensation. */
async function creerCompte(db: SupabaseClient, admin: SupabaseClient, c: Creation) {
  const motDePasse = motDePasseTemporaire();
  const email = c.email.trim().toLowerCase();
  const { data: auth, error: authErr } = await admin.auth.admin.createUser({
    email, password: motDePasse, email_confirm: true,
  });
  if (authErr || !auth.user) throw new HttpError(400, `Création du compte d'authentification impossible : ${authErr?.message}`);

  const rollback = async (utilisateurId?: string) => {
    if (utilisateurId) await db.from("utilisateur").delete().eq("id", utilisateurId);
    await admin.auth.admin.deleteUser(auth.user!.id);
  };
  const { data: util, error: utilErr } = await db.from("utilisateur").insert({
    auth_user_id: auth.user.id,
    email,
    nom: c.nom.trim(),
    role: c.role,
    // RG-04 / UC-C-27 / UC-A-14 : changement obligatoire à la première connexion des comptes de gestion.
    doit_changer_mot_de_passe: true,
    cree_par: c.createdBy,
    lot_creation_id: c.lotCreationId ?? null,
  }).select("id").single();
  if (utilErr || !util) { await rollback(); throw new HttpError(400, utilErr?.message ?? "Création du compte impossible"); }

  if (c.role === "ETUDIANT") {
    const { error: etuErr } = await db.from("etudiant").insert({
      matricule: c.matricule, programme: c.programme, niveau: c.niveau, utilisateur_id: util.id,
    });
    if (etuErr) {
      // L'insertion de l'utilisateur est annulée par suppression de l'utilisateur Auth (FK SET NULL) puis de la ligne.
      await rollback(util.id as string);
      throw new HttpError(400, etuErr.message);
    }
  }
  try {
    await envoyerIdentifiants(email, c.nom.trim(), motDePasse);
  } catch (e) {
    await rollback(util.id as string);
    if (e instanceof EchecEnvoiIdentifiants) throw new HttpError(502, e.message);
    throw new HttpError(502, "L'e-mail d'identifiants n'a pas pu être envoyé. Le compte a été annulé.");
  }
  return { utilisateurId: util.id as string, email };
}

async function importerComptes(db: SupabaseClient, admin: SupabaseClient, acteur: string, body: Record<string, unknown>) {
  const role = body.role_cible as Role;
  const lignes = (body.lignes as Ligne[]) ?? [];
  if (!["ETUDIANT", "COORDONNATEUR"].includes(role)) {
    throw new HttpError(400, "RG-06 : seuls des comptes étudiants ou coordonnateurs peuvent être importés");
  }
  if (!Array.isArray(lignes) || lignes.length === 0 || lignes.length > 2000) {
    throw new HttpError(400, "Le fichier doit contenir entre 1 et 2000 lignes");
  }
  const { data: lotId, error: lotErr } = await db.rpc("creer_lot_import", {
    p_type: "COMPTES", p_role_cible: role, p_nom_fichier: String(body.nom_fichier ?? "import"),
    p_chemin_fichier: String(body.chemin_fichier ?? ""), p_format: body.format === "EXCEL" ? "EXCEL" : "CSV",
    p_nombre_lignes: lignes.length,
  });
  if (lotErr) throw new HttpError(400, lotErr.message);

  const erreur = (num: number, champ: string, motif: string, ligne: Ligne) =>
    db.rpc("enregistrer_erreur_import", {
      p_lot_id: lotId, p_numero_ligne: num, p_champ: champ, p_motif: motif, p_ligne: ligne,
    });

  const vus = new Set<string>();
  const matricules = new Set<string>();
  let reussies = 0, erreurs = 0;

  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    const num = l.numero_ligne ?? i + 2;
    const email = (l.email ?? "").trim().toLowerCase();
    const nom = (l.nom ?? "").trim();
    const matricule = (l.matricule ?? "").trim().toUpperCase();
    let motif: string | null = null, champ = "";

    if (!email) { motif = "CHAMP_MANQUANT"; champ = "email"; }
    else if (!nom) { motif = "CHAMP_MANQUANT"; champ = "nom"; }
    else if (role === "ETUDIANT" && !matricule) { motif = "CHAMP_MANQUANT"; champ = "matricule"; }
    else if (role === "ETUDIANT" && !(l.programme ?? "").trim()) { motif = "CHAMP_MANQUANT"; champ = "programme"; }
    else if (role === "ETUDIANT" && !(l.niveau ?? "").trim()) { motif = "CHAMP_MANQUANT"; champ = "niveau"; }
    else if (!EMAIL_RE.test(email)) { motif = "EMAIL_INVALIDE"; champ = "email"; }
    else {
      const { data: ok } = await db.rpc("is_email_institutionnel", { p_email: email });
      if (!ok) { motif = "DOMAINE_NON_AUTORISE"; champ = "email"; }
      else if (vus.has(email)) { motif = "EMAIL_DUPLIQUE"; champ = "email"; }
      else if (role === "ETUDIANT" && matricules.has(matricule)) { motif = "MATRICULE_DUPLIQUE"; champ = "matricule"; }
      else {
        const { data: existant } = await db.from("utilisateur").select("id").eq("email", email).maybeSingle();
        if (existant) { motif = "EMAIL_DUPLIQUE"; champ = "email"; }
        else if (role === "ETUDIANT") {
          const { data: m } = await db.from("etudiant").select("id").eq("matricule", matricule).maybeSingle();
          if (m) { motif = "MATRICULE_DUPLIQUE"; champ = "matricule"; }
        }
      }
    }

    if (!motif) {
      try {
        await creerCompte(db, admin, {
          email, nom, role, matricule, programme: l.programme?.trim(), niveau: l.niveau?.trim(),
          lotCreationId: lotId as string, createdBy: acteur,
        });
        vus.add(email);
        if (role === "ETUDIANT") matricules.add(matricule);
        reussies++;
        continue;
      } catch (e) {
        motif = e instanceof EchecEnvoiIdentifiants ? "AUTRE" : /email/i.test(String(e)) ? "EMAIL_DUPLIQUE" : /matricule/i.test(String(e)) ? "MATRICULE_DUPLIQUE" : "FORMAT_INVALIDE";
        champ = e instanceof EchecEnvoiIdentifiants ? "email" : motif === "MATRICULE_DUPLIQUE" ? "matricule" : motif === "EMAIL_DUPLIQUE" ? "email" : "ligne";
      }
    }
    await erreur(num, champ, motif!, l);
    erreurs++;
  }

  const { error: finErr } = await db.rpc("finaliser_lot_import", {
    p_lot_id: lotId, p_nombre_lignes: lignes.length, p_reussies: reussies, p_erreurs: erreurs,
  });
  if (finErr) throw new HttpError(500, finErr.message);
  return { lotId, reussies, erreurs };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (req.method !== "POST") throw new HttpError(405, "Méthode non autorisée");
    const body = await req.json();
    const db = userClient(req);
    const acteur = await exigerAdministrateur(db);
    const admin = adminClient();

    switch (body.action) {
      case "create_account": {
        const role = body.role as Role;
        if (!["ETUDIANT", "COORDONNATEUR", "ADMINISTRATEUR"].includes(role)) throw new HttpError(400, "Rôle invalide");
        if (!body.email || !EMAIL_RE.test(String(body.email))) throw new HttpError(400, "E-mail invalide");
        if (!body.nom?.trim()) throw new HttpError(400, "Le nom est obligatoire");
        if (role === "ETUDIANT" && !(body.matricule && body.programme && body.niveau)) {
          throw new HttpError(400, "Matricule, programme et niveau sont obligatoires pour un étudiant");
        }
        const r = await creerCompte(db, admin, { ...body, createdBy: acteur });
        return json({ ok: true, ...r }, 201);
      }

      case "update_account": {
        const cible = await utilisateurAuthId(db, body.utilisateur_id);
        const patch: Record<string, unknown> = {};
        if (body.nom !== undefined) patch.nom = String(body.nom).trim();
        if (body.email !== undefined) patch.email = String(body.email).trim().toLowerCase();
        if (Object.keys(patch).length) {
          const { error } = await db.from("utilisateur").update(patch).eq("id", cible.id);
          if (error) throw new HttpError(400, error.message);
          if (patch.email && cible.auth_user_id) {
            const { error: e2 } = await admin.auth.admin.updateUserById(cible.auth_user_id, { email: patch.email as string, email_confirm: true });
            if (e2) {
              await db.from("utilisateur").update({ email: cible.email }).eq("id", cible.id);
              throw new HttpError(400, e2.message);
            }
          }
        }
        if (cible.role === "ETUDIANT" && (body.matricule || body.programme || body.niveau)) {
          const profil: Record<string, unknown> = {};
          if (body.matricule) profil.matricule = String(body.matricule).trim().toUpperCase();
          if (body.programme) profil.programme = String(body.programme).trim();
          if (body.niveau) profil.niveau = String(body.niveau).trim();
          const { error } = await db.from("etudiant").update(profil).eq("utilisateur_id", cible.id);
          if (error) throw new HttpError(400, error.message);
        }
        return json({ ok: true });
      }

      case "set_status": {
        const statut = body.statut === "ACTIF" ? "ACTIF" : "DESACTIVE";
        const cible = await utilisateurAuthId(db, body.utilisateur_id);
        // RG-05 est appliquée par le trigger check_utilisateur_regles (dernier administrateur actif).
        const { error } = await db.from("utilisateur").update({ statut }).eq("id", cible.id);
        if (error) throw new HttpError(400, error.message);
        if (cible.auth_user_id) {
          await admin.auth.admin.updateUserById(cible.auth_user_id, { ban_duration: statut === "ACTIF" ? "none" : "87600h" });
        }
        return json({ ok: true });
      }

      case "reset_password": {
        verifierConfigurationEmail();
        const cible = await utilisateurAuthId(db, body.utilisateur_id);
        if (!cible.auth_user_id) throw new HttpError(400, "Compte sans authentification associée");
        const motDePasse = motDePasseTemporaire();
        const { error } = await admin.auth.admin.updateUserById(cible.auth_user_id, { password: motDePasse });
        if (error) throw new HttpError(400, error.message);
        const { error: e2 } = await db.from("utilisateur").update({ doit_changer_mot_de_passe: true }).eq("id", cible.id);
        if (e2) throw new HttpError(400, e2.message);
        try {
          await envoyerIdentifiants(cible.email, cible.nom, motDePasse);
        } catch {
          throw new HttpError(502, "Le mot de passe a été réinitialisé, mais l'e-mail n'a pas pu être envoyé. Configurez l'envoi e-mail puis réinitialisez-le à nouveau.");
        }
        await db.rpc("journaliser_evenement", {
          p_type_action: "REINITIALISATION_MOT_DE_PASSE", p_cible_type: "utilisateur", p_cible_id: cible.id,
        });
        return json({ ok: true });
      }

      case "import_accounts":
        return json({ ok: true, ...(await importerComptes(db, admin, acteur, body)) });

      default:
        throw new HttpError(400, "Action inconnue");
    }
  } catch (e) {
    if (e instanceof HttpError) return json({ ok: false, error: e.message }, e.status);
    return json({ ok: false, error: String(e instanceof Error ? e.message : e) }, 500);
  }
});
