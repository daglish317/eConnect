import { useMemo, useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { normalizeText } from '@/core/utils/format';
import { Note, NoteCorrection } from '../models/Note';
import { noteService } from '../services/NoteService';

/** UC-C-21 / UC-C-22 : correction des notes d'un semestre et validation des corrections. */
export function useNotesSemestreViewModel(semestreId: string) {
  const notes = useAsync(() => noteService.listerParSemestre(semestreId), [semestreId]);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Note | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const action = useAction();

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return (notes.data ?? []).filter((n) => !q || normalizeText(`${n.matricule} ${n.etudiantNom} ${n.matiereCode}`).includes(q));
  }, [notes.data, query]);
  const enVerification = (notes.data ?? []).filter((n) => n.statut === 'EN_VERIFICATION').length;

  const corriger = async (input: NoteCorrection) => {
    if (!editing) return;
    const ok = await action.run(async () => { await noteService.corriger(editing, input); return true; });
    if (ok) {
      setEditing(null);
      setMessage({ tone: 'success', text: 'Note corrigée : elle repasse en vérification et doit être revalidée avant republication.' });
      await notes.reload();
    }
  };
  const validerCorrections = async () => {
    const r = await action.run(() => noteService.validerCorrections(semestreId));
    if (!r) return;
    setMessage(r.ok
      ? { tone: 'success', text: `${r.notes ?? 0} note(s) revalidée(s). Vous pouvez republier le semestre.` }
      : { tone: 'warning', text: `${r.anomalies} anomalie(s) : validation impossible.` });
    await notes.reload();
  };

  return { notes, filtered, query, setQuery, editing, setEditing, corriger, validerCorrections, enVerification, message, busy: action.running, error: action.error?.message ?? null, clearError: action.clearError };
}
