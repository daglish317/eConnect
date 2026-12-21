import { StatutNote, TypeEvaluation, TypeSemestre } from '@/core/types/enums';

/** Classe Note du diagramme, enrichie des libellés nécessaires à l'affichage coordonnateur. */
export interface Note {
  id: string;
  typeEvaluation: TypeEvaluation;
  libelleEvaluation: string;
  valeur: number;
  statut: StatutNote;
  lotImportId: string | null;
  ligneSource: number | null;
  etudiantId: string;
  matricule: string;
  etudiantNom: string;
  programmationId: string;
  semestreId: string;
  semestreType: TypeSemestre;
  anneeLibelle: string;
  matiereCode: string;
  matiereIntitule: string;
}

export type NoteCorrection = { valeur: string; libelleEvaluation: string; typeEvaluation: TypeEvaluation };

export type ResultatLifecycle = { ok: boolean; anomalies: number; notes?: number };

export const TYPE_EVALUATION_LABELS: Record<TypeEvaluation, string> = {
  CONTROLE_CONTINU: 'Contrôle continu', EXAMEN: 'Examen', TP: 'TP', AUTRE: 'Autre',
};
export const STATUT_NOTE_LABELS: Record<StatutNote, string> = {
  BROUILLON: 'Brouillon', EN_VERIFICATION: 'En vérification', VALIDEE: 'Validée', REJETEE: 'Rejetée',
};
