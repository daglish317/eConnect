SET local check_function_bodies = off;

CREATE TABLE "public"."annee_academique" (
  "id"         uuid NOT NULL DEFAULT gen_random_uuid(),
  "libelle"    text NOT NULL,
  "date_debut" date NOT NULL,
  "date_fin"   date NOT NULL,
  CONSTRAINT "annee_academique_libelle_key" UNIQUE (libelle),
  CONSTRAINT "annee_academique_pkey" PRIMARY KEY (id),
  CONSTRAINT "chk_annee_dates" CHECK ((date_fin > date_debut))
);

ALTER TABLE "public"."annee_academique"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."configuration_systeme" (
  "id"                     uuid NOT NULL DEFAULT gen_random_uuid(),
  "domaine_institutionnel" text NOT NULL,
  CONSTRAINT "configuration_systeme_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."configuration_systeme"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."envoi_notification" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "notification_id"   uuid                     NOT NULL,
  "jeton_appareil_id" uuid,
  "date_tentative"    timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "envoi_notification_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."envoi_notification"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."etudiant" (
  "id"             uuid NOT NULL DEFAULT gen_random_uuid(),
  "matricule"      text NOT NULL,
  "programme"      text NOT NULL,
  "niveau"         text NOT NULL,
  "utilisateur_id" uuid NOT NULL,
  CONSTRAINT "etudiant_matricule_key" UNIQUE (matricule),
  CONSTRAINT "etudiant_pkey" PRIMARY KEY (id),
  CONSTRAINT "etudiant_utilisateur_id_key" UNIQUE (utilisateur_id)
);

ALTER TABLE "public"."etudiant"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."jeton_appareil" (
  "id"             uuid NOT NULL DEFAULT gen_random_uuid(),
  "utilisateur_id" uuid NOT NULL,
  "token"          text NOT NULL,
  CONSTRAINT "jeton_appareil_pkey" PRIMARY KEY (id),
  CONSTRAINT "jeton_appareil_token_key" UNIQUE (token)
);

ALTER TABLE "public"."jeton_appareil"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."journal_audit" (
  "id"        uuid NOT NULL DEFAULT gen_random_uuid(),
  "acteur_id" uuid,
  CONSTRAINT "journal_audit_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."journal_audit"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."ligne_erreur_import" (
  "id"             uuid    NOT NULL DEFAULT gen_random_uuid(),
  "numero_ligne"   integer NOT NULL,
  "champ_concerne" text    NOT NULL,
  CONSTRAINT "ligne_erreur_import_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."ligne_erreur_import"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."lot_import" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  CONSTRAINT "lot_import_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."lot_import"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."matiere" (
  "id"       uuid    NOT NULL DEFAULT gen_random_uuid(),
  "code"     text    NOT NULL,
  "intitule" text    NOT NULL,
  "credits"  integer NOT NULL,
  CONSTRAINT "chk_matiere_credits" CHECK ((credits > 0)),
  CONSTRAINT "matiere_code_key" UNIQUE (code),
  CONSTRAINT "matiere_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."matiere"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."note" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  CONSTRAINT "note_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."note"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."notification" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "destinataire_id" uuid                     NOT NULL,
  "type"            text                     NOT NULL,
  "contenu"         text                     NOT NULL,
  "publication_id"  uuid,
  "est_lue"         boolean                  NOT NULL DEFAULT false,
  "date_creation"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "notification_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."notification"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."programmation_matiere" (
  "id"          uuid NOT NULL DEFAULT gen_random_uuid(),
  "matiere_id"  uuid NOT NULL,
  "semestre_id" uuid NOT NULL,
  CONSTRAINT "programmation_matiere_pkey" PRIMARY KEY (id),
  CONSTRAINT "uq_programmation_matiere_semestre" UNIQUE (matiere_id, semestre_id)
);

ALTER TABLE "public"."programmation_matiere"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."publication" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  CONSTRAINT "publication_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."publication"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."semestre" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  CONSTRAINT "semestre_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."semestre"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."utilisateur" (
  "id"           uuid NOT NULL DEFAULT gen_random_uuid(),
  "auth_user_id" uuid,
  "email"        text NOT NULL,
  "nom"          text NOT NULL,
  CONSTRAINT "utilisateur_auth_user_id_key" UNIQUE (auth_user_id),
  CONSTRAINT "utilisateur_email_key" UNIQUE (email),
  CONSTRAINT "utilisateur_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."utilisateur"
  ENABLE ROW LEVEL SECURITY;

CREATE TYPE "public"."motif_erreur" AS ENUM (
  'MATRICULE_INCONNU',
  'MATIERE_INCONNUE',
  'NOTE_INVALIDE',
  'DOUBLON',
  'SEMESTRE_INCOHERENT',
  'ANNEE_INCOHERENTE',
  'FORMAT_INVALIDE',
  'AUTRE'
);

ALTER TABLE "public"."ligne_erreur_import"
  ADD COLUMN "motif" public.motif_erreur NOT NULL;

ALTER TABLE "public"."ligne_erreur_import"
  ADD COLUMN "donnee_brute" text;

ALTER TABLE "public"."ligne_erreur_import"
  ADD COLUMN "lot_import_id" uuid NOT NULL;

CREATE TYPE "public"."plateforme_appareil" AS ENUM (
  'ANDROID',
  'IOS',
  'AUTRE'
);

ALTER TABLE "public"."jeton_appareil"
  ADD COLUMN "plateforme" public.plateforme_appareil NOT NULL;

ALTER TABLE "public"."jeton_appareil"
  ADD COLUMN "date_enregistrement" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE TYPE "public"."politique_hors_ligne" AS ENUM (
  'AUTORISEE',
  'INTERDITE'
);

ALTER TABLE "public"."configuration_systeme"
  ADD COLUMN "politique_hors_ligne" public.politique_hors_ligne NOT NULL DEFAULT 'INTERDITE'::public.politique_hors_ligne;

ALTER TABLE "public"."configuration_systeme"
  ADD COLUMN "date_modification" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."configuration_systeme"
  ADD COLUMN "modifie_par" uuid;

CREATE TYPE "public"."role_utilisateur" AS ENUM (
  'ETUDIANT',
  'COORDONNATEUR',
  'ADMINISTRATEUR'
);

ALTER TABLE "public"."utilisateur"
  ADD COLUMN "role" public.role_utilisateur NOT NULL;

CREATE TYPE "public"."statut_compte" AS ENUM (
  'ACTIF',
  'DESACTIVE'
);

ALTER TABLE "public"."utilisateur"
  ADD COLUMN "statut" public.statut_compte NOT NULL DEFAULT 'ACTIF'::public.statut_compte;

ALTER TABLE "public"."utilisateur"
  ADD COLUMN "doit_changer_mot_de_passe" boolean NOT NULL DEFAULT false;

ALTER TABLE "public"."utilisateur"
  ADD COLUMN "cree_le" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."utilisateur"
  ADD COLUMN "cree_par" uuid;

CREATE TYPE "public"."statut_envoi_notification" AS ENUM (
  'EN_ATTENTE',
  'REUSSI',
  'ECHEC'
);

ALTER TABLE "public"."envoi_notification"
  ADD COLUMN "statut_envoi" public.statut_envoi_notification NOT NULL DEFAULT 'EN_ATTENTE'::public.statut_envoi_notification;

ALTER TABLE "public"."envoi_notification"
  ADD COLUMN "message_erreur" text;

ALTER TABLE "public"."envoi_notification"
  ADD COLUMN "reponse_fcm" text;

CREATE TYPE "public"."statut_lot_import" AS ENUM (
  'BROUILLON',
  'EN_VERIFICATION',
  'VALIDE',
  'REJETE'
);

CREATE TYPE "public"."statut_note" AS ENUM (
  'BROUILLON',
  'EN_VERIFICATION',
  'VALIDEE',
  'REJETEE'
);

CREATE TYPE "public"."statut_programmation_matiere" AS ENUM (
  'ACTIVE',
  'RETIREE'
);

ALTER TABLE "public"."programmation_matiere"
  ADD COLUMN "statut" public.statut_programmation_matiere NOT NULL DEFAULT 'ACTIVE'::public.statut_programmation_matiere;

CREATE TYPE "public"."statut_publication" AS ENUM (
  'ACTIVE',
  'RETIREE'
);

ALTER TABLE "public"."publication"
  ADD COLUMN "statut" public.statut_publication NOT NULL DEFAULT 'ACTIVE'::public.statut_publication;

ALTER TABLE "public"."publication"
  ADD COLUMN "date_publication" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."publication"
  ADD COLUMN "date_retrait" timestamp WITH time zone;

ALTER TABLE "public"."publication"
  ADD COLUMN "semestre_id" uuid NOT NULL;

ALTER TABLE "public"."publication"
  ADD COLUMN "auteur_id" uuid NOT NULL;

CREATE TYPE "public"."type_action_audit" AS ENUM (
  'CONNEXION',
  'DECONNEXION',
  'CREATION_COMPTE',
  'MODIFICATION_COMPTE',
  'DESACTIVATION_COMPTE',
  'IMPORT_NOTES',
  'IMPORT_COMPTES',
  'VERIFICATION_LOT',
  'VALIDATION_NOTES',
  'PUBLICATION',
  'RETRAIT_PUBLICATION',
  'MODIFICATION_NOTE',
  'CHANGEMENT_MOT_DE_PASSE',
  'REINITIALISATION_MOT_DE_PASSE',
  'CONFIGURATION',
  'AUTRE'
);

ALTER TABLE "public"."journal_audit"
  ADD COLUMN "type_action" public.type_action_audit NOT NULL;

ALTER TABLE "public"."journal_audit"
  ADD COLUMN "cible_type" text;

ALTER TABLE "public"."journal_audit"
  ADD COLUMN "cible_id" uuid;

ALTER TABLE "public"."journal_audit"
  ADD COLUMN "ancienne_valeur" text;

ALTER TABLE "public"."journal_audit"
  ADD COLUMN "nouvelle_valeur" text;

ALTER TABLE "public"."journal_audit"
  ADD COLUMN "date_action" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE TYPE "public"."type_evaluation" AS ENUM (
  'CONTROLE_CONTINU',
  'EXAMEN',
  'TP',
  'AUTRE'
);

ALTER TABLE "public"."note"
  ADD COLUMN "type_evaluation" public.type_evaluation NOT NULL;

ALTER TABLE "public"."note"
  ADD COLUMN "libelle_evaluation" text NOT NULL;

ALTER TABLE "public"."note"
  ADD COLUMN "valeur" numeric(5,2) NOT NULL;

ALTER TABLE "public"."note"
  ADD COLUMN "statut" public.statut_note NOT NULL DEFAULT 'BROUILLON'::public.statut_note;

ALTER TABLE "public"."note"
  ADD COLUMN "etudiant_id" uuid NOT NULL;

ALTER TABLE "public"."note"
  ADD COLUMN "programmation_matiere_id" uuid NOT NULL;

ALTER TABLE "public"."note"
  ADD COLUMN "lot_import_id" uuid;

CREATE TYPE "public"."type_lot" AS ENUM (
  'NOTES',
  'COMPTES'
);

ALTER TABLE "public"."lot_import"
  ADD COLUMN "type" public.type_lot NOT NULL;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "role_cible" public.role_utilisateur;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "statut_lot_import" public.statut_lot_import NOT NULL DEFAULT 'BROUILLON'::public.statut_lot_import;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "nom_fichier" text NOT NULL;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "chemin_fichier" text NOT NULL;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "nombre_lignes" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "nombre_reussies" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "nombre_erreurs" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "auteur_id" uuid NOT NULL;

ALTER TABLE "public"."lot_import"
  ADD COLUMN "date_import" timestamp WITH time zone NOT NULL DEFAULT now();

CREATE TYPE "public"."type_semestre" AS ENUM (
  'S1',
  'S2'
);

ALTER TABLE "public"."semestre"
  ADD COLUMN "type" public.type_semestre NOT NULL;

ALTER TABLE "public"."semestre"
  ADD COLUMN "date_debut" date NOT NULL;

ALTER TABLE "public"."semestre"
  ADD COLUMN "date_fin" date NOT NULL;

ALTER TABLE "public"."semestre"
  ADD COLUMN "est_en_cours" boolean NOT NULL DEFAULT false;

ALTER TABLE "public"."semestre"
  ADD COLUMN "annee_academique_id" uuid NOT NULL;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
  RETURNS event_trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'pg_catalog'
  AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

ALTER TABLE "public"."envoi_notification"
  ADD CONSTRAINT "envoi_notification_jeton_appareil_id_fkey" FOREIGN KEY (jeton_appareil_id) REFERENCES public.jeton_appareil(id) ON DELETE SET NULL;

ALTER TABLE "public"."lot_import"
  ADD CONSTRAINT "chk_lot_nb_erreurs" CHECK ((nombre_erreurs >= 0));

ALTER TABLE "public"."lot_import"
  ADD CONSTRAINT "chk_lot_nb_lignes" CHECK ((nombre_lignes >= 0));

ALTER TABLE "public"."lot_import"
  ADD CONSTRAINT "chk_lot_nb_reussies" CHECK ((nombre_reussies >= 0));

ALTER TABLE "public"."lot_import"
  ADD CONSTRAINT "chk_lot_role_cible" CHECK (((type <> 'COMPTES'::public.type_lot) OR (role_cible IS NOT NULL)));

ALTER TABLE "public"."lot_import"
  ADD CONSTRAINT "chk_lot_total" CHECK (((nombre_reussies + nombre_erreurs) <= nombre_lignes));

ALTER TABLE "public"."ligne_erreur_import"
  ADD CONSTRAINT "ligne_erreur_import_lot_import_id_fkey" FOREIGN KEY (lot_import_id) REFERENCES public.lot_import(id) ON DELETE CASCADE;

ALTER TABLE "public"."note"
  ADD CONSTRAINT "chk_note_valeur" CHECK ((valeur >= (0)::numeric));

ALTER TABLE "public"."note"
  ADD CONSTRAINT "note_etudiant_id_fkey" FOREIGN KEY (etudiant_id) REFERENCES public.etudiant(id) ON DELETE CASCADE;

ALTER TABLE "public"."note"
  ADD CONSTRAINT "note_lot_import_id_fkey" FOREIGN KEY (lot_import_id) REFERENCES public.lot_import(id) ON DELETE SET NULL;

ALTER TABLE "public"."note"
  ADD CONSTRAINT "uq_note_etudiant_programmation_libelle" UNIQUE (etudiant_id, programmation_matiere_id, libelle_evaluation);

ALTER TABLE "public"."envoi_notification"
  ADD CONSTRAINT "envoi_notification_notification_id_fkey" FOREIGN KEY (notification_id) REFERENCES public.notification(id) ON DELETE CASCADE;

ALTER TABLE "public"."programmation_matiere"
  ADD CONSTRAINT "programmation_matiere_matiere_id_fkey" FOREIGN KEY (matiere_id) REFERENCES public.matiere(id) ON DELETE RESTRICT;

ALTER TABLE "public"."note"
  ADD CONSTRAINT "note_programmation_matiere_id_fkey" FOREIGN KEY (programmation_matiere_id) REFERENCES public.programmation_matiere(id) ON DELETE RESTRICT;

ALTER TABLE "public"."notification"
  ADD CONSTRAINT "notification_publication_id_fkey" FOREIGN KEY (publication_id) REFERENCES public.publication(id) ON DELETE CASCADE;

ALTER TABLE "public"."semestre"
  ADD CONSTRAINT "chk_semestre_dates" CHECK ((date_fin > date_debut));

ALTER TABLE "public"."semestre"
  ADD CONSTRAINT "semestre_annee_academique_id_fkey" FOREIGN KEY (annee_academique_id) REFERENCES public.annee_academique(id) ON DELETE CASCADE;

ALTER TABLE "public"."programmation_matiere"
  ADD CONSTRAINT "programmation_matiere_semestre_id_fkey" FOREIGN KEY (semestre_id) REFERENCES public.semestre(id) ON DELETE CASCADE;

ALTER TABLE "public"."publication"
  ADD CONSTRAINT "publication_semestre_id_fkey" FOREIGN KEY (semestre_id) REFERENCES public.semestre(id) ON DELETE RESTRICT;

ALTER TABLE "public"."semestre"
  ADD CONSTRAINT "uq_semestre_annee_type" UNIQUE (annee_academique_id, TYPE);

ALTER TABLE "public"."utilisateur"
  ADD CONSTRAINT "utilisateur_auth_user_id_fkey" FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE "public"."configuration_systeme"
  ADD CONSTRAINT "configuration_systeme_modifie_par_fkey" FOREIGN KEY (modifie_par) REFERENCES public.utilisateur(id) ON DELETE SET NULL;

ALTER TABLE "public"."etudiant"
  ADD CONSTRAINT "etudiant_utilisateur_id_fkey" FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateur(id) ON DELETE CASCADE;

ALTER TABLE "public"."jeton_appareil"
  ADD CONSTRAINT "jeton_appareil_utilisateur_id_fkey" FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateur(id) ON DELETE CASCADE;

ALTER TABLE "public"."journal_audit"
  ADD CONSTRAINT "journal_audit_acteur_id_fkey" FOREIGN KEY (acteur_id) REFERENCES public.utilisateur(id) ON DELETE SET NULL;

ALTER TABLE "public"."lot_import"
  ADD CONSTRAINT "lot_import_auteur_id_fkey" FOREIGN KEY (auteur_id) REFERENCES public.utilisateur(id) ON DELETE RESTRICT;

ALTER TABLE "public"."notification"
  ADD CONSTRAINT "notification_destinataire_id_fkey" FOREIGN KEY (destinataire_id) REFERENCES public.utilisateur(id) ON DELETE CASCADE;

ALTER TABLE "public"."publication"
  ADD CONSTRAINT "publication_auteur_id_fkey" FOREIGN KEY (auteur_id) REFERENCES public.utilisateur(id) ON DELETE RESTRICT;

ALTER TABLE "public"."utilisateur"
  ADD CONSTRAINT "utilisateur_cree_par_fkey" FOREIGN KEY (cree_par) REFERENCES public.utilisateur(id) ON DELETE SET NULL;

CREATE INDEX idx_envoi_notification_jeton_id ON public.envoi_notification USING btree (jeton_appareil_id);

CREATE INDEX idx_envoi_notification_notification_id ON public.envoi_notification USING btree (notification_id);

CREATE INDEX idx_etudiant_utilisateur_id ON public.etudiant USING btree (utilisateur_id);

CREATE INDEX idx_jeton_appareil_utilisateur_id ON public.jeton_appareil USING btree (utilisateur_id);

CREATE INDEX idx_journal_audit_acteur_id ON public.journal_audit USING btree (acteur_id);

CREATE INDEX idx_ligne_erreur_lot_id ON public.ligne_erreur_import USING btree (lot_import_id);

CREATE INDEX idx_note_etudiant_id ON public.note USING btree (etudiant_id);

CREATE INDEX idx_note_lot_import_id ON public.note USING btree (lot_import_id);

CREATE INDEX idx_note_programmation_id ON public.note USING btree (programmation_matiere_id);

CREATE INDEX idx_notification_destinataire_id ON public.notification USING btree (destinataire_id);

CREATE INDEX idx_notification_publication_id ON public.notification USING btree (publication_id);

CREATE INDEX idx_programmation_matiere_matiere_id ON public.programmation_matiere USING btree (matiere_id);

CREATE INDEX idx_programmation_matiere_semestre_id ON public.programmation_matiere USING btree (semestre_id);

CREATE INDEX idx_publication_auteur_id ON public.publication USING btree (auteur_id);

CREATE INDEX idx_publication_semestre_id ON public.publication USING btree (semestre_id);

CREATE INDEX idx_semestre_annee_id ON public.semestre USING btree (annee_academique_id);

CREATE UNIQUE INDEX uniq_publication_active_par_semestre ON public.publication USING btree (semestre_id)
  WHERE (statut = 'ACTIVE'::public.statut_publication);

CREATE UNIQUE INDEX uniq_semestre_en_cours ON public.semestre USING btree (est_en_cours)
  WHERE (est_en_cours = true);

CREATE EVENT TRIGGER "ensure_rls"
  ON ddl_command_end
  WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  EXECUTE FUNCTION "public"."rls_auto_enable"();

GRANT EXECUTE ON FUNCTION "public"."rls_auto_enable"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."rls_auto_enable"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."rls_auto_enable"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."rls_auto_enable"() TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."annee_academique" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."annee_academique" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."annee_academique" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."annee_academique" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."configuration_systeme" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."configuration_systeme" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."configuration_systeme" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."configuration_systeme" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."envoi_notification" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."envoi_notification" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."envoi_notification" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."envoi_notification" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."etudiant" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."etudiant" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."etudiant" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."etudiant" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jeton_appareil" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."jeton_appareil" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jeton_appareil" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."jeton_appareil" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."journal_audit" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."journal_audit" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."journal_audit" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."journal_audit" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ligne_erreur_import" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."ligne_erreur_import" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ligne_erreur_import" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."ligne_erreur_import" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."lot_import" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."lot_import" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."lot_import" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."lot_import" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."matiere" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."matiere" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."matiere" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."matiere" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."note" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."note" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."note" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."note" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notification" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."notification" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notification" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notification" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."programmation_matiere" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."programmation_matiere" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."programmation_matiere" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."programmation_matiere" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."publication" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."publication" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."publication" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."publication" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."semestre" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."semestre" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."semestre" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."semestre" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."utilisateur" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."utilisateur" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."utilisateur" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."utilisateur" TO "service_role";

