import { StatutPublication, TypeSemestre } from '@/core/types/enums';

/** État d'un semestre vis-à-vis de la publication (vue v_etat_semestre). */
export interface EtatSemestre {
  semestreId: string;
  type: TypeSemestre;
  anneeLibelle: string;
  estEnCours: boolean;
  notesValidees: number;
  notesEnVerification: number;
  notesBrouillon: number;
  publicationActiveId: string | null;
  datePublicationActive: string | null;
  nombreRetraits: number;
}

/** Classe Publication du diagramme : un événement de publication (les retraits/republications sont conservés). */
export interface Publication {
  id: string;
  statut: StatutPublication;
  datePublication: string;
  dateRetrait: string | null;
  motifRetrait: string | null;
  semestreId: string;
  semestreLabel: string;
  auteurNom: string;
}

export const etatLabel = (e: EtatSemestre): string => `${e.type} — ${e.anneeLibelle}`;
