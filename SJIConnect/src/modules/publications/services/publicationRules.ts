import { EtatSemestre } from '../models/Publication';

/** RG-09 / RG-10 : renvoie la raison pour laquelle la publication est impossible, ou null si elle est possible. */
export function raisonNonPubliable(e: EtatSemestre): string | null {
  if (e.publicationActiveId) return 'Une publication est déjà active pour ce semestre (RG-09).';
  if (e.notesValidees === 0) return 'Aucune note validée pour ce semestre.';
  if (e.notesEnVerification > 0) return `${e.notesEnVerification} note(s) en vérification : validez-les avant de publier.`;
  if (e.notesBrouillon > 0) return `${e.notesBrouillon} note(s) en brouillon : vérifiez et validez-les avant de publier.`;
  return null;
}
