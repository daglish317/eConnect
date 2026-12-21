import { StatutProgrammation, TypeSemestre } from '@/core/types/enums';

export interface AnneeAcademique { id: string; libelle: string; dateDebut: string; dateFin: string }
export interface Semestre {
  id: string; type: TypeSemestre; dateDebut: string; dateFin: string; estEnCours: boolean;
  anneeAcademiqueId: string; anneeLibelle?: string;
}
export interface Matiere { id: string; code: string; intitule: string; credits: number }
export interface ProgrammationMatiere {
  id: string; matiereId: string; semestreId: string; statut: StatutProgrammation; matiere?: Matiere;
}

export type AnneeInput = { libelle: string; dateDebut: string; dateFin: string };
export type SemestreInput = { type: TypeSemestre; dateDebut: string; dateFin: string; anneeAcademiqueId: string };
export type MatiereInput = { code: string; intitule: string; credits: number };

export const semestreLabel = (s: Pick<Semestre, 'type' | 'anneeLibelle'>): string =>
  s.anneeLibelle ? `${s.type} — ${s.anneeLibelle}` : s.type;
