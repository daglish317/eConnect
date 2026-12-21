import { AppError } from '@/core/errors/AppError';
import { parseNote } from '@/core/utils/notes';
import { Note, NoteCorrection } from '../models/Note';
import { NoteRepository, noteRepository } from '../repositories/NoteRepository';

/** Cycle de vie des notes : brouillon → vérification → validation, corrections (UC-C-15 → C-18, C-21). */
export class NoteService {
  constructor(private readonly repo: NoteRepository = noteRepository) {}

  listerParLot = (lotId: string) => this.repo.listerParLot(lotId);
  listerParSemestre = (semestreId: string) => this.repo.listerParSemestre(semestreId);
  validerCorrections = (semestreId: string) => this.repo.validerCorrections(semestreId);
  rejeterLot = (lotId: string) => this.repo.rejeterLot(lotId);

  async corriger(note: Note, input: NoteCorrection): Promise<void> {
    const valeur = parseNote(input.valeur);
    if (valeur === null) throw new AppError('VALIDATION', 'La note doit être comprise entre 0 et 20 (deux décimales au plus).');
    if (!input.libelleEvaluation.trim()) throw new AppError('VALIDATION', 'Le libellé de l\'évaluation est obligatoire.');
    if (note.statut === 'REJETEE') throw new AppError('REGLE_METIER', 'Une note rejetée ne peut pas être modifiée.');
    await this.repo.corriger(note.id, valeur, input.libelleEvaluation.trim(), input.typeEvaluation);
  }

  /** UC-C-17 : renvoie un message d'anomalie lorsque la vérification échoue (le lot reste en brouillon). */
  async lancerVerification(lotId: string): Promise<string | null> {
    const r = await this.repo.lancerVerification(lotId);
    return r.ok ? null : `${r.anomalies} anomalie(s) détectée(s) : consultez le rapport d'erreurs, corrigez puis relancez la vérification.`;
  }

  /** UC-C-18. */
  async valider(lotId: string): Promise<string | null> {
    const r = await this.repo.validerLot(lotId);
    return r.ok ? null : `${r.anomalies} anomalie(s) détectée(s) : la validation est impossible tant qu'elles subsistent.`;
  }
}

export const noteService = new NoteService();
