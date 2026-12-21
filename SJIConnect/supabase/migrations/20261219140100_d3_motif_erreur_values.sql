-- D3 — Alignement de l'énumération MotifErreur sur le diagramme de classes.
-- Les motifs liés aux comptes servent au moteur d'import commun (import des comptes, D1).
alter type public.motif_erreur add value if not exists 'CHAMP_MANQUANT';
alter type public.motif_erreur add value if not exists 'MATRICULE_DUPLIQUE';
alter type public.motif_erreur add value if not exists 'EMAIL_INVALIDE';
alter type public.motif_erreur add value if not exists 'EMAIL_DUPLIQUE';
alter type public.motif_erreur add value if not exists 'DOMAINE_NON_AUTORISE';
alter type public.motif_erreur add value if not exists 'ROLE_INVALIDE';
-- Le schéma distant utilisait SEMESTRE_INCOHERENT / ANNEE_INCOHERENTE ; le diagramme de classes
-- nomme ces motifs SEMESTRE_INVALIDE / ANNEE_INVALIDE. Les anciennes valeurs sont conservées
-- (un enum PostgreSQL ne permet pas de retirer une valeur) mais ne sont plus émises.
alter type public.motif_erreur add value if not exists 'SEMESTRE_INVALIDE';
alter type public.motif_erreur add value if not exists 'ANNEE_INVALIDE';
