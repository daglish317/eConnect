# Note de livraison D4 — Publications et traçabilité

Projet : SJI Connect / eConnect
Module : D4 — Publications, notifications, journal d'audit, préparation FCM
Date : 2026-12-17
Auteur : D4

## 1. Périmètre couvert

- Table `publication` : compléments de traçabilité, règles métier, triggers.
- Table `notification` : enum de type, colonnes de lecture/envoi, index, RLS.
- Table `envoi_notification` : traçabilité FCM (retries, message_id).
- Table `journal_audit` : niveau de criticité, index, append-only.
- Fonctions utilitaires : `current_user_role()`, `current_utilisateur_id()`, `current_etudiant_id()`, `notifications_a_envoyer()`, `marquer_notification_envoyee()`.
- RLS : policies sur `publication`, `notification`, `envoi_notification`, `journal_audit`.
- Triggers : validation lot `VALIDE`, retrait avec `date_retrait`, notification `RETRAIT_PUBLICATION`.
- Préparation FCM : fonctions worker + squelette Edge Function (sans secret).

## 2. Tables modifiées et nouvelles colonnes

### `public.publication`

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `lot_import_id` | `uuid` | FK `lot_import(id)` ON DELETE SET NULL | Lot validé à l'origine |
| `created_at` | `timestamptz` | NOT NULL DEFAULT now() | Horodatage création |
| `updated_at` | `timestamptz` | NOT NULL DEFAULT now() | Trigger `set_updated_at` |
| `retire_par` | `uuid` | FK `utilisateur(id)` ON DELETE SET NULL | Auteur du retrait |
| `motif_retrait` | `text` | | Raison du retrait |

**Contraintes existantes conservées** : `uniq_publication_active_par_semestre` (1 seule publication ACTIVE par semestre), FK `semestre_id` ON DELETE RESTRICT, FK `auteur_id` ON DELETE RESTRICT.

### `public.notification`

| Colonne / changement | Type | Contrainte | Rôle |
|---|---|---|---|
| `type` (converti) | enum `type_notification` | NOT NULL | `PUBLICATION_RESULTATS`, `RETRAIT_PUBLICATION`, `AUTRE` |
| `date_lecture` | `timestamptz` | | Horodatage précis de lecture |
| `date_envoi` | `timestamptz` | | Date d'envoi FCM effectif |
| `statut_envoi` | enum `statut_envoi_notification` | NOT NULL DEFAULT 'EN_ATTENTE' | Statut global agrégé |
| FK `publication_id` | | passée en ON DELETE SET NULL | Conserver l'historique |

**Index ajoutés** : `idx_notification_destinataire_non_lue` (partiel `WHERE est_lue = false`), `idx_notification_date_creation`, `idx_notification_statut_envoi`.

### `public.envoi_notification`

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `date_envoi_reussie` | `timestamptz` | | Horodatage du succès |
| `tentative_numero` | `integer` | NOT NULL DEFAULT 1, CHECK >= 1 | Numéro de tentative |
| `fcm_message_id` | `text` | | ID retourné par FCM |

**Contraintes ajoutées** : `chk_envoi_tentative_positif`, `chk_envoi_reussie_coherente` (REUSSI ⇒ date non nulle).

**Index ajoutés** : `idx_envoi_notification_statut`, `idx_envoi_notification_date_tentative`.

### `public.journal_audit`

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `adresse_ip` | `inet` | | IP de l'acteur (optionnel) |
| `niveau` | enum `niveau_audit` | NOT NULL DEFAULT 'INFO' | `INFO`, `AVERTISSEMENT`, `CRITIQUE` |

**Index ajoutés** : `idx_journal_audit_date_action`, `idx_journal_audit_cible (cible_type, cible_id)`, `idx_journal_audit_type_action`, `idx_journal_audit_niveau`.

## 3. Fonctions SQL

| Fonction | Type | SECURITY DEFINER | Accès | Rôle |
|---|---|---|---|---|
| `current_user_role()` | SQL stable | oui | authenticated | Rôle de l'utilisateur courant |
| `current_utilisateur_id()` | SQL stable | oui | authenticated | `utilisateur.id` de l'utilisateur courant |
| `current_etudiant_id()` | SQL stable | oui | authenticated | `etudiant.id` de l'utilisateur courant |
| `notifications_a_envoyer()` | SQL stable | oui | service_role | 100 notifications EN_ATTENTE + jetons |
| `marquer_notification_envoyee(uuid, statut_envoi_notification, timestamptz)` | SQL | oui | service_role | Met à jour statut_envoi/date_envoi |
| `set_updated_at()` | trigger | non | interne | Met à jour `updated_at` |
| `check_publication_lot_valide()` | trigger | non | interne | Bloque si lot non VALIDE |
| `check_publication_retrait()` | trigger | non | interne | Exige `date_retrait` au retrait |
| `notify_publication_retrait()` | trigger | oui | interne | Crée les notifications RETRAIT_PUBLICATION |
| `guard_notification_update()` | trigger | non | interne | Limite les colonnes modifiables par le destinataire |

## 4. Triggers

| Trigger | Table | Événement | Effet |
|---|---|---|---|
| `trg_publication_updated_at` | `publication` | BEFORE UPDATE | Met à jour `updated_at` |
| `trg_publication_check_lot_valide` | `publication` | BEFORE INSERT/UPDATE OF `lot_import_id` | Bloque si lot non `VALIDE` |
| `trg_publication_check_retrait` | `publication` | BEFORE UPDATE OF `statut` | Exige `date_retrait` si ACTIVE → RETIREE |
| `trg_publication_notify_retrait` | `publication` | AFTER UPDATE OF `statut` | Crée une notification `RETRAIT_PUBLICATION` par étudiant concerné |
| `trg_notification_guard_update` | `notification` | BEFORE UPDATE (si role authenticated) | Autorise seulement `est_lue` et `date_lecture` |

## 5. Politiques RLS

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `publication` | Étudiant : publications ACTIVE de son semestre avec note VALIDEE. Coord/Admin : tout. | Coord/Admin | Coord/Admin | interdit (`using false`) |
| `notification` | Destinataire uniquement | interdit — via service_role/trigger | Destinataire uniquement, colonnes limitées par trigger | interdit |
| `envoi_notification` | Admin uniquement | interdit — via service_role | interdit — via service_role | interdit |
| `journal_audit` | Admin uniquement | interdit — via service_role | interdit | interdit (append-only) |

## 6. Politiques temporaires créées pour les tests D4

**À reprendre par les modules concernés** (signalé au propriétaire) :

| Policy | Table | Module cible | Raison |
|---|---|---|---|
| `utilisateur_select_self` | `utilisateur` | D1 | Permet à `current_utilisateur_id()` de lire sa ligne |
| `etudiant_select_self` | `etudiant` | D1 | Permet à `current_etudiant_id()` de lire sa ligne |
| `programmation_matiere_select_temp` | `programmation_matiere` | D2 | Permet à la policy `publication_select` de joindre |
| `note_select_temp` | `note` | D3 | Permet à la policy `publication_select` de vérifier les notes VALIDEE |

## 7. Architecture FCM (préparée, non déployée)

**Flux** :
1. `AFTER UPDATE OF statut ON publication` (trigger `notify_publication_retrait`) crée les `notification` `RETRAIT_PUBLICATION` avec `statut_envoi = 'EN_ATTENTE'`.
2. Un job / trigger `pg_net` appelle l'Edge Function `send-notification` (à implémenter).
3. L'Edge Function :
   - lit `notifications_a_envoyer()` (via `service_role`),
   - obtient un access token OAuth2 depuis `FCM_SERVICE_ACCOUNT_JSON` (secret Supabase),
   - appelle FCM HTTP v1,
   - écrit un `envoi_notification` par jeton (EN_ATTENTE → REUSSI/ECHEC),
   - appelle `marquer_notification_envoyee()`.
4. L'app mobile : enregistre/supprime son `jeton_appareil`, lit ses `notification` (RLS), met à jour `est_lue`/`date_lecture`.

**Secrets** (jamais dans Git, jamais dans `EXPO_PUBLIC_*`) :
- `FCM_SERVICE_ACCOUNT_JSON` (service account Firebase, à définir via `supabase secrets set`)
- `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` : fournis automatiquement aux Edge Functions.

**Fichier prévu** : `supabase/functions/send-notification/index.ts` (squelette fourni, `getFcmAccessToken()` à implémenter).

## 8. Dépendances envers les autres modules

| Module | Dépendance | Statut |
|---|---|---|
| D1 | `utilisateur` (`auth_user_id`, `role`), `etudiant` (`utilisateur_id`), `jeton_appareil` (`utilisateur_id`, `token`, `plateforme`) | Tables présentes dans le schéma distant |
| D2 | `semestre`, `annee_academique`, `matiere`, `programmation_matiere` | Tables présentes |
| D3 | `lot_import` (`statut_lot_import`), `note` (`statut`, `etudiant_id`, `programmation_matiere_id`) | Tables présentes |

## 9. Procédure de test local (résumé)

1. Appliquer les migrations : `npx supabase migration up`.
2. Seed : créer 3 `auth.users` (admin, coord, étudiant), 3 `public.utilisateur`, 1 `etudiant`, 1 `annee_academique`, 1 `semestre`, 1 `matiere`, 1 `programmation_matiere`, 1 `lot_import VALIDE`, 1 `note VALIDEE`, 1 `publication ACTIVE`, 1 `notification`.
3. Tests RLS : simuler `authenticated` avec `set local request.jwt.claims` + `request.jwt.claim.sub` pour chaque rôle, vérifier les compteurs `publication`, `notification`, `journal_audit`, `envoi_notification`.
   - Étudiant : `1, 1, 0, 0`
   - Coordonnateur : `1, 0, 0, 0`
   - Admin : `1, 0, 0, 0`
4. Tests triggers :
   - Retrait publication (`ACTIVE → RETIREE` + `date_retrait`) → 1 notification `RETRAIT_PUBLICATION` créée.
   - Retrait sans `date_retrait` → erreur attendue.
   - Publication sur lot `BROUILLON` → erreur attendue.
5. Tests FCM : insérer un `jeton_appareil`, appeler `select * from public.notifications_a_envoyer()` → 1 ligne attendue.

**Résultats obtenus** : tous conformes.

## 10. Liste des migrations D4

| # | Fichier | Contenu |
|---|---|---|
| 1 | `20261216164925_d4_current_user_role.sql` | `current_user_role()` |
| 2 | `20261216170354_d4_publication_complements.sql` | Colonnes, triggers lot VALIDE / retrait / updated_at |
| 3 | `20261217144118_d4_notification_complements.sql` | Enum type, colonnes, FK SET NULL, index |
| 4 | `20261217144118_d4_envoi_notification_complements.sql` | Colonnes, contraintes, index |
| 5 | `20261217144823_d4_journal_audit_complements.sql` | Colonnes `adresse_ip`, `niveau`, index |
| 6 | `20261217145440_d4_rls_policies.sql` | Policies RLS (4 tables) + guard notification |
| 7 | `20261217165532_d4_triggers_notification_retrait.sql` | Trigger retrait + notification |
| 8 | `20261217171830_d4_fcm_edge_function.sql` | Fonctions worker + doc FCM |

*(Les politiques temporaires `utilisateur_select_self`, `etudiant_select_self`, `programmation_matiere_select_temp`, `note_select_temp` ont été créées via SQL Editor pour débloquer les tests ; à intégrer dans une migration dédiée ou à reprendre par D1/D2/D3.)*

## 11. Points ouverts / à valider par le propriétaire

- **Policies temporaires** : les 4 policies ci-dessus sont à déplacer/reprendre par D1/D2/D3.
- **Edge Function FCM** : squelette fourni, `getFcmAccessToken()` à implémenter ; déploiement à autoriser.
- **Rétention `journal_audit`** : aucune purge prévue pour l'instant ; à décider (ex. purge > 1 an via `service_role`).
- **`notification.type`** : conversion `text → enum` faite avec fallback `AUTRE` ; vérifier côté distant qu'aucune valeur existante n'est perdue.
- **`envoi_notification.jeton_appareil_id`** : FK ON DELETE SET NULL déjà présente.