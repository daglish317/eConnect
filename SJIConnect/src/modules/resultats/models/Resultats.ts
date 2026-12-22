import { PolitiqueHorsLigne, TypeEvaluation, TypeSemestre } from '@/core/types/enums';

export interface NoteResultat { id: string; typeEvaluation: TypeEvaluation; libelle: string; valeur: number }

/** Unité d'enseignement (matière programmée) avec les notes publiées de l'étudiant. */
export interface UniteEnseignement {
  programmationId: string; code: string; intitule: string; credits: number; notes: NoteResultat[]; moyenneIndicative: number | null;
}

export interface SemestreResultats {
  semestreId: string; type: TypeSemestre; anneeId: string; anneeLibelle: string; estEnCours: boolean;
  datePublication: string | null; ues: UniteEnseignement[];
}

export interface ProfilAcademique { matricule: string; programme: string; niveau: string }
export interface SemestreCourant { semestreId: string; type: TypeSemestre; anneeLibelle: string }

/** Photographie des résultats publiés de l'étudiant ; c'est cet objet qui est mis en cache hors ligne. */
export interface SnapshotResultats {
  utilisateurId: string;
  synchroniseLe: string;
  politiqueHorsLigne: PolitiqueHorsLigne;
  profilAcademique: ProfilAcademique | null;
  semestreCourant: SemestreCourant | null;
  semestres: SemestreResultats[];
}

export type SourceDonnees = 'RESEAU' | 'CACHE';
export interface ResultatsCharges { snapshot: SnapshotResultats; source: SourceDonnees }

export const semestreTitre = (s: Pick<SemestreResultats, 'type' | 'anneeLibelle'>): string => `${s.type} — ${s.anneeLibelle}`;
