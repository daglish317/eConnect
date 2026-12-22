// Énumérations du diagramme de classes (cahier v1.2) telles qu'implémentées en base.
export type Role = 'ETUDIANT' | 'COORDONNATEUR' | 'ADMINISTRATEUR';
export type StatutCompte = 'ACTIF' | 'DESACTIVE';
export type PlateformeAppareil = 'ANDROID' | 'IOS' | 'AUTRE';
export type TypeSemestre = 'S1' | 'S2';
export type StatutProgrammation = 'ACTIVE' | 'RETIREE';
export type PolitiqueHorsLigne = 'AUTORISEE' | 'INTERDITE';
export type TypeEvaluation = 'CONTROLE_CONTINU' | 'EXAMEN' | 'TP' | 'AUTRE';
export type StatutNote = 'BROUILLON' | 'EN_VERIFICATION' | 'VALIDEE' | 'REJETEE';
export type TypeLot = 'NOTES' | 'COMPTES';
export type StatutLot = 'BROUILLON' | 'EN_VERIFICATION' | 'VALIDE' | 'REJETE';
export type StatutTraitementLot = 'EN_TRAITEMENT' | 'TERMINE' | 'TERMINE_AVEC_ERREURS' | 'ECHOUE';
export type FormatFichier = 'CSV' | 'EXCEL';
export type StatutPublication = 'ACTIVE' | 'RETIREE';
export type TypeNotification = 'PUBLICATION_RESULTATS' | 'RETRAIT_PUBLICATION' | 'AUTRE';
export type StatutEnvoi = 'EN_ATTENTE' | 'REUSSI' | 'ECHEC';
export type NiveauAudit = 'INFO' | 'AVERTISSEMENT' | 'CRITIQUE';
export type MotifErreur =
  | 'FORMAT_INVALIDE' | 'CHAMP_MANQUANT' | 'MATRICULE_INCONNU' | 'MATRICULE_DUPLIQUE'
  | 'MATIERE_INCONNUE' | 'NOTE_INVALIDE' | 'SEMESTRE_INVALIDE' | 'ANNEE_INVALIDE' | 'DOUBLON'
  | 'EMAIL_INVALIDE' | 'EMAIL_DUPLIQUE' | 'DOMAINE_NON_AUTORISE' | 'ROLE_INVALIDE';
export type TypeActionAudit =
  | 'CONNEXION' | 'DECONNEXION' | 'CREATION_COMPTE' | 'MODIFICATION_COMPTE' | 'ACTIVATION_COMPTE'
  | 'DESACTIVATION_COMPTE' | 'REINITIALISATION_MOT_DE_PASSE' | 'CHANGEMENT_MOT_DE_PASSE'
  | 'IMPORT_NOTES' | 'IMPORT_COMPTES' | 'LANCEMENT_VERIFICATION' | 'VALIDATION_NOTES' | 'MODIFICATION_NOTE'
  | 'CREATION_ANNEE_ACADEMIQUE' | 'MODIFICATION_ANNEE_ACADEMIQUE' | 'CREATION_SEMESTRE'
  | 'MODIFICATION_SEMESTRE' | 'CREATION_MATIERE' | 'MODIFICATION_MATIERE'
  | 'CREATION_PROGRAMMATION_MATIERE' | 'RETRAIT_PROGRAMMATION_MATIERE'
  | 'PUBLICATION' | 'RETRAIT_PUBLICATION' | 'REPUBLICATION' | 'MODIFICATION_CONFIG'
  | 'VERIFICATION_LOT' | 'CONFIGURATION' | 'AUTRE';

export const ROLE_LABELS: Record<Role, string> = {
  ETUDIANT: 'Étudiant',
  COORDONNATEUR: 'Coordonnateur',
  ADMINISTRATEUR: 'Administrateur',
};
