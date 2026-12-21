import { NoteResultat, SemestreResultats } from '../models/Resultats';

/** Formes brutes renvoyées par PostgREST pour la consultation étudiante. */
export type NoteRow = {
  id: string; type_evaluation: NoteResultat['typeEvaluation']; libelle_evaluation: string; valeur: number;
  programmation_matiere: {
    id: string;
    matiere: { code: string; intitule: string; credits: number } | null;
    semestre: {
      id: string; type: SemestreResultats['type']; est_en_cours: boolean;
      annee_academique: { id: string; libelle: string } | null;
    } | null;
  } | null;
};
export type PublicationRow = { semestre_id: string; date_publication: string };
