# Note de livraison D1 — Comptes et accès

Projet : SJI Connect / eConnect
Module : D1 — Supabase Auth, profils utilisateurs, configuration système, appareils/jetons
Date : 2026-12-19
Auteur : D1

## 1. Périmètre couvert

- Validation du domaine institutionnel (UC-E-02).
- Gestion des comptes (`utilisateur`), profils étudiants (`etudiant`), configuration système (`configuration_systeme`), appareils/jetons (`jeton_appareil`).
- RLS sur les 4 tables D1.
- Reprise des policies temporaires D4 (`utilisateur_select_self`, `etudiant_select_self`) en policies définitives.
- Réutilisation des fonctions D4 (`current_user_role`, `current_utilisateur_id`, `current_etudiant_id`) sans les recréer.

## 2. Décisions actées

| # | Décision |
|---|---|
| Q-D1-1 | Fonction `is_email_institutionnel(email text) boolean` créée en D1 |
| Q-D1-2 | Pas de trigger auto sur `auth.users` ; création des comptes via `service_role` / Edge Function admin |
| Q-D1-3 | `configuration_systeme` est un singleton via contrainte CHECK sur `id = '00000000-0000-0000-0000-000000000001'` |
| Q-D1-4 | RLS : `utilisateur` self+coord/admin, `etudiant` self+coord/admin, `configuration_systeme` lecture authenticated / écriture admin, `jeton_appareil` CRUD propriétaire |
| Q-D1-5 | `utilisateur_select_self` et `etudiant_select_self` reprises en policies définitives ; `programmation_matiere_select_temp` et `note_select_temp` restent à D2/D3 |
| Q-D1-6 | `current_user_role()`, `current_utilisateur_id()`, `current_etudiant_id()` réutilisées telles quelles |

## 3. Tables D1 (état existant + compléments)

### `public.utilisateur` — existante, pas de nouvelle colonne

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `id` | `uuid` | PK, DEFAULT gen_random_uuid() | Identifiant interne |
| `auth_user_id` | `uuid` | UNIQUE, FK `auth.users(id)` ON DELETE SET NULL | Lien vers Supabase Auth |
| `email` | `text` | NOT NULL, UNIQUE | Email institutionnel |
| `nom` | `text` | NOT NULL | Nom affiché |
| `role` | `role_utilisateur` | NOT NULL | ETUDIANT / COORDONNATEUR / ADMINISTRATEUR |
| `statut` | `statut_compte` | NOT NULL DEFAULT 'ACTIF' | ACTIF / DESACTIVE |
| `doit_changer_mot_de_passe` | `boolean` | NOT NULL DEFAULT false | Flag premier login |
| `cree_le` | `timestamptz` | NOT NULL DEFAULT now() | Horodatage |
| `cree_par` | `uuid` | FK `utilisateur(id)` ON DELETE SET NULL | Créateur |

### `public.etudiant` — existante, pas de nouvelle colonne

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `id` | `uuid` | PK | Identifiant |
| `matricule` | `text` | NOT NULL, UNIQUE | Matricule étudiant |
| `programme` | `text` | NOT NULL | Programme |
| `niveau` | `text` | NOT NULL | Niveau |
| `utilisateur_id` | `uuid` | NOT NULL, UNIQUE, FK `utilisateur(id)` ON DELETE CASCADE | Lien profil |

### `public.configuration_systeme` — existante, contrainte singleton ajoutée

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `id` | `uuid` | PK, CHECK `id = '00000000-0000-0000-0000-000000000001'` | Identifiant singleton |
| `domaine_institutionnel` | `text` | NOT NULL | Ex. `saintjeaningenieur.org` |
| `politique_hors_ligne` | `politique_hors_ligne` | NOT NULL DEFAULT 'INTERDITE' | AUTORISEE / INTERDITE |
| `date_modification` | `timestamptz` | NOT NULL DEFAULT now() | Horodatage |
| `modifie_par` | `uuid` | FK `utilisateur(id)` ON DELETE SET NULL | Auteur |

**Contrainte ajoutée** : `chk_configuration_systeme_singleton` (CHECK sur `id`).

### `public.jeton_appareil` — existante, pas de nouvelle colonne

| Colonne | Type | Contrainte | Rôle |
|---|---|---|---|
| `id` | `uuid` | PK | Identifiant |
| `utilisateur_id` | `uuid` | NOT NULL, FK `utilisateur(id)` ON DELETE CASCADE | Propriétaire |
| `token` | `text` | NOT NULL, UNIQUE | Token FCM |
| `plateforme` | `plateforme_appareil` | NOT NULL | ANDROID / IOS / AUTRE |
| `date_enregistrement` | `timestamptz` | NOT NULL DEFAULT now() | Horodatage |

## 4. Fonctions SQL D1

| Fonction | Type | SECURITY DEFINER | Accès | Rôle |
|---|---|---|---|---|
| `get_domaine_institutionnel()` | SQL stable | oui | authenticated | Lit `domaine_institutionnel` depuis `configuration_systeme` |
| `is_email_institutionnel(p_email text)` | SQL stable | oui | authenticated + service_role | Vérifie que l'email est exactement `<local>@<domaine>` (un seul `@`, pas de sous-domaine, insensible à la casse) |

**Explication** :
- `is_email_institutionnel` : `split_part(p_email, '@', 2) = lower(domaine)` + contrôle du nombre de `@` = 1. Refuse les sous-domaines et les emails à plusieurs `@`.
- `get_domaine_institutionnel()` : `SECURITY DEFINER` pour lire `configuration_systeme` indépendamment de la RLS.

## 5. Triggers D1

| Trigger | Table | Événement | Effet |
|---|---|---|---|
| `trg_configuration_systeme_date_modification` | `configuration_systeme` | BEFORE UPDATE | Met à jour `date_modification = now()` |
| `trg_utilisateur_check_domaine` | `utilisateur` | BEFORE INSERT/UPDATE OF `email` | Vérifie `is_email_institutionnel(new.email)`, lève une exception sinon |

## 6. Politiques RLS D1

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `utilisateur` | self (`auth_user_id = auth.uid()`) + COORDONNATEUR/ADMINISTRATEUR tout | ADMINISTRATEUR | ADMINISTRATEUR | ADMINISTRATEUR |
| `etudiant` | self (`utilisateur_id = current_utilisateur_id()`) + COORDONNATEUR/ADMINISTRATEUR tout | ADMINISTRATEUR | ADMINISTRATEUR | ADMINISTRATEUR |
| `configuration_systeme` | authenticated (lecture seule) | ADMINISTRATEUR | ADMINISTRATEUR | interdit (`using false`) |
| `jeton_appareil` | propriétaire (`utilisateur_id = current_utilisateur_id()`) | propriétaire | propriétaire | propriétaire |

**Explication** :
- `utilisateur` : chaque utilisateur lit sa ligne ; coordonnateur/admin lit tout ; seul l'admin écrit.
- `etudiant` : chaque étudiant lit sa ligne ; coordonnateur/admin lit tout ; seul l'admin écrit.
- `configuration_systeme` : tous les authentifiés lisent (domaine + politique hors ligne) ; seul l'admin modifie ; pas de suppression.
- `jeton_appareil` : chaque utilisateur gère ses propres jetons FCM ; personne ne voit ni ne modifie les jetons des autres.

## 7. Reprise des policies temporaires D4

| Policy temporaire D4 | Action D1 |
|---|---|
| `utilisateur_select_self` | Supprimée et remplacée par `utilisateur_select` (définitive) |
| `etudiant_select_self` | Supprimée et remplacée par `etudiant_select` (définitive) |
| `programmation_matiere_select_temp` | Laissée à D2 |
| `note_select_temp` | Laissée à D3 |

## 8. Liste des migrations D1

| # | Fichier | Contenu |
|---|---|---|
| 1 | `20261219120009_d1_configuration_singleton.sql` | Contrainte CHECK singleton + trigger `date_modification` + donnée initiale |
| 2 | `20261219121017_d1_is_email_institutionnel.sql` | Fonctions `get_domaine_institutionnel` et `is_email_institutionnel` |
| 3 | `20261219124313_d1_utilisateur_check_domaine.sql` | Trigger de validation du domaine sur `utilisateur` |
| 4 | `20261219130053_d1_rls_policies.sql` | Policies RLS sur les 4 tables D1 |

## 9. Procédure de test local (résumé)

1. Appliquer les migrations : `npx supabase migration up`.
2. Vérifier `configuration_systeme` : `select * from public.configuration_systeme;` → 1 ligne avec `domaine_institutionnel = 'saintjeaningenieur.org'`.
3. Tester `is_email_institutionnel` :

```sql
select
  public.is_email_institutionnel('jean.paul@saintjeaningenieur.org')     as ok_valide,      -- true
  public.is_email_institutionnel('jean.paul@SAINTJEANINGENIEUR.ORG')    as ok_majuscules,  -- true
  public.is_email_institutionnel('jean.paul@gmail.com')                 as ko_domaine,     -- false
  public.is_email_institutionnel('jean.paul@sub.saintjeaningenieur.org') as ko_sousdomaine, -- false
  public.is_email_institutionnel('jean.paul@bar@saintjeaningenieur.org') as ko_double_at,   -- false
  public.is_email_institutionnel(null)                                  as ko_null;        -- false
