import { ImportSchema } from '@/core/import/schema';

/** Colonnes attendues pour un import de notes (UC-C-07). Alias tolérés pour les en-têtes courants. */
export const NOTES_SCHEMA: ImportSchema = {
  name: 'notes',
  columns: [
    { key: 'matricule', label: 'matricule', required: true },
    { key: 'code_matiere', label: 'code_matiere', required: true, aliases: ['code', 'matiere', 'code_ue', 'ue'] },
    { key: 'annee_academique', label: 'annee_academique', required: true, aliases: ['annee', 'annee_universitaire'] },
    { key: 'semestre', label: 'semestre', required: true },
    { key: 'type_evaluation', label: 'type_evaluation', required: true, aliases: ['type', 'evaluation'] },
    { key: 'libelle_evaluation', label: 'libelle_evaluation', required: true, aliases: ['libelle', 'intitule_evaluation'] },
    { key: 'valeur', label: 'valeur', required: true, aliases: ['note'] },
  ],
};
