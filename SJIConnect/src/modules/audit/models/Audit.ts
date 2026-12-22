import { NiveauAudit, TypeActionAudit } from '@/core/types/enums';

/** Classe JournalAudit du diagramme (lecture seule ; aucune adresse IP ni donnée d'appareil — RG-17). */
export interface EntreeAudit {
  id: string;
  acteurNom: string;
  typeAction: TypeActionAudit;
  cibleType: string | null;
  cibleId: string | null;
  ancienneValeur: string | null;
  nouvelleValeur: string | null;
  niveau: NiveauAudit;
  dateAction: string;
}

export type CategorieAudit = 'TOUT' | 'COMPTES' | 'IMPORTS' | 'NOTES' | 'PUBLICATIONS' | 'REFERENTIEL' | 'SECURITE';

export const CATEGORIES: Record<CategorieAudit, { label: string; types: TypeActionAudit[] | null }> = {
  TOUT: { label: 'Tout', types: null },
  COMPTES: { label: 'Comptes', types: ['CREATION_COMPTE', 'MODIFICATION_COMPTE', 'ACTIVATION_COMPTE', 'DESACTIVATION_COMPTE', 'REINITIALISATION_MOT_DE_PASSE', 'IMPORT_COMPTES'] },
  IMPORTS: { label: 'Imports', types: ['IMPORT_NOTES', 'IMPORT_COMPTES', 'LANCEMENT_VERIFICATION', 'VERIFICATION_LOT'] },
  NOTES: { label: 'Notes', types: ['VALIDATION_NOTES', 'MODIFICATION_NOTE', 'LANCEMENT_VERIFICATION'] },
  PUBLICATIONS: { label: 'Publications', types: ['PUBLICATION', 'RETRAIT_PUBLICATION', 'REPUBLICATION'] },
  REFERENTIEL: { label: 'Référentiel', types: ['CREATION_ANNEE_ACADEMIQUE', 'MODIFICATION_ANNEE_ACADEMIQUE', 'CREATION_SEMESTRE', 'MODIFICATION_SEMESTRE', 'CREATION_MATIERE', 'MODIFICATION_MATIERE', 'CREATION_PROGRAMMATION_MATIERE', 'RETRAIT_PROGRAMMATION_MATIERE', 'MODIFICATION_CONFIG', 'CONFIGURATION'] },
  SECURITE: { label: 'Sécurité', types: ['CONNEXION', 'DECONNEXION', 'CHANGEMENT_MOT_DE_PASSE', 'REINITIALISATION_MOT_DE_PASSE'] },
};

export const ACTION_LABELS: Record<TypeActionAudit, string> = {
  CONNEXION: 'Connexion', DECONNEXION: 'Déconnexion', CREATION_COMPTE: 'Création de compte', MODIFICATION_COMPTE: 'Modification de compte',
  ACTIVATION_COMPTE: 'Activation de compte', DESACTIVATION_COMPTE: 'Désactivation de compte',
  REINITIALISATION_MOT_DE_PASSE: 'Réinitialisation du mot de passe', CHANGEMENT_MOT_DE_PASSE: 'Changement de mot de passe',
  IMPORT_NOTES: 'Import de notes', IMPORT_COMPTES: 'Import de comptes', LANCEMENT_VERIFICATION: 'Lancement de vérification',
  VALIDATION_NOTES: 'Validation de notes', MODIFICATION_NOTE: 'Modification de note',
  CREATION_ANNEE_ACADEMIQUE: 'Création d\'année', MODIFICATION_ANNEE_ACADEMIQUE: 'Modification d\'année',
  CREATION_SEMESTRE: 'Création de semestre', MODIFICATION_SEMESTRE: 'Modification de semestre',
  CREATION_MATIERE: 'Création de matière', MODIFICATION_MATIERE: 'Modification de matière',
  CREATION_PROGRAMMATION_MATIERE: 'Programmation de matière', RETRAIT_PROGRAMMATION_MATIERE: 'Retrait de programmation',
  PUBLICATION: 'Publication', RETRAIT_PUBLICATION: 'Retrait de publication', REPUBLICATION: 'Republication',
  MODIFICATION_CONFIG: 'Modification de la configuration', VERIFICATION_LOT: 'Vérification de lot', CONFIGURATION: 'Configuration', AUTRE: 'Autre action',
};

/** Libellés courts utilisés dans le tableau de bord et les listes d'opérations. */
export const ACTION_SHORT_LABELS: Record<TypeActionAudit, string> = {
  CONNEXION: 'Connexion', DECONNEXION: 'Déconnexion', CREATION_COMPTE: 'Compte créé', MODIFICATION_COMPTE: 'Compte modifié',
  ACTIVATION_COMPTE: 'Compte activé', DESACTIVATION_COMPTE: 'Compte désactivé',
  REINITIALISATION_MOT_DE_PASSE: 'Mot de passe réinitialisé', CHANGEMENT_MOT_DE_PASSE: 'Mot de passe modifié',
  IMPORT_NOTES: 'Import de notes', IMPORT_COMPTES: 'Import de comptes', LANCEMENT_VERIFICATION: 'Vérification lancée',
  VALIDATION_NOTES: 'Notes validées', MODIFICATION_NOTE: 'Note modifiée',
  CREATION_ANNEE_ACADEMIQUE: 'Année créée', MODIFICATION_ANNEE_ACADEMIQUE: 'Année modifiée',
  CREATION_SEMESTRE: 'Semestre créé', MODIFICATION_SEMESTRE: 'Semestre modifié',
  CREATION_MATIERE: 'Matière créée', MODIFICATION_MATIERE: 'Matière modifiée',
  CREATION_PROGRAMMATION_MATIERE: 'Programmation créée', RETRAIT_PROGRAMMATION_MATIERE: 'Programmation retirée',
  PUBLICATION: 'Résultats publiés', RETRAIT_PUBLICATION: 'Publication retirée', REPUBLICATION: 'Résultats republiés',
  MODIFICATION_CONFIG: 'Paramètres modifiés', VERIFICATION_LOT: 'Lot vérifié', CONFIGURATION: 'Configuration', AUTRE: 'Autre action',
};
