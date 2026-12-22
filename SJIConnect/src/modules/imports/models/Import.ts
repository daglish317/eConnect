import {
  FormatFichier, MotifErreur, Role, StatutLot, StatutTraitementLot, TypeLot,
} from '@/core/types/enums';

/** Classe LotImport du diagramme. */
export interface LotImport {
  id: string;
  type: TypeLot;
  roleCible: Role | null;
  statutLot: StatutLot;
  statutTraitement: StatutTraitementLot;
  formatFichier: FormatFichier;
  nomFichier: string;
  cheminFichier: string;
  nombreLignes: number;
  nombreReussies: number;
  nombreErreurs: number;
  auteurId: string;
  auteurNom?: string;
  dateImport: string;
}

/** Classe LigneErreurImport du diagramme (donnée brute déjà masquée côté serveur, RG-14). */
export interface LigneErreurImport {
  id: string;
  numeroLigne: number;
  champConcerne: string;
  motif: MotifErreur;
  donneeBrute: string | null;
}

export const MOTIF_LABELS: Record<MotifErreur, string> = {
  FORMAT_INVALIDE: 'Format invalide',
  CHAMP_MANQUANT: 'Champ manquant',
  MATRICULE_INCONNU: 'Matricule inconnu',
  MATRICULE_DUPLIQUE: 'Matricule dupliqué',
  MATIERE_INCONNUE: 'Matière inconnue ou non programmée',
  NOTE_INVALIDE: 'Note invalide (0 à 20)',
  SEMESTRE_INVALIDE: 'Semestre invalide',
  ANNEE_INVALIDE: 'Année académique inconnue',
  DOUBLON: 'Doublon',
  EMAIL_INVALIDE: 'E-mail invalide',
  EMAIL_DUPLIQUE: 'E-mail déjà utilisé',
  DOMAINE_NON_AUTORISE: 'Domaine non autorisé',
  ROLE_INVALIDE: 'Rôle invalide',
};

export const STATUT_LOT_LABELS: Record<StatutLot, string> = {
  BROUILLON: 'Brouillon', EN_VERIFICATION: 'En vérification', VALIDE: 'Validé', REJETE: 'Rejeté',
};
export const STATUT_TRAITEMENT_LABELS: Record<StatutTraitementLot, string> = {
  EN_TRAITEMENT: 'En traitement', TERMINE: 'Terminé', TERMINE_AVEC_ERREURS: 'Terminé avec erreurs', ECHOUE: 'Échoué',
};
