import { useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { importNotesService } from '@/modules/imports/services/ImportNotesService';
import { Note, NoteCorrection } from '../models/Note';
import { noteService } from '../services/NoteService';

export function useLotDetailViewModel(lotId: string) {
  const lot = useAsync(() => importNotesService.obtenirLot(lotId), [lotId]);
  const erreurs = useAsync(() => importNotesService.listerErreurs(lotId), [lotId]);
  const notes = useAsync(() => noteService.listerParLot(lotId), [lotId]);
  const [onglet, setOnglet] = useState<'notes' | 'erreurs'>('notes');
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [editing, setEditing] = useState<Note | null>(null);
  const action = useAction();

  const reloadAll = async () => { await Promise.all([lot.reload(), erreurs.reload(), notes.reload()]); };

  const verifier = async () => {
    setMessage(null);
    const r = await action.run(() => noteService.lancerVerification(lotId));
    if (r === undefined) return;
    setMessage(r ? { tone: 'warning', text: r } : { tone: 'success', text: 'Vérification réussie : le lot est en vérification.' });
    await reloadAll();
  };
  const valider = async () => {
    setMessage(null);
    const r = await action.run(() => noteService.valider(lotId));
    if (r === undefined) return;
    setMessage(r ? { tone: 'warning', text: r } : { tone: 'success', text: 'Lot validé : les notes peuvent être publiées.' });
    await reloadAll();
  };
  const rejeter = async () => {
    const ok = await action.run(async () => { await noteService.rejeterLot(lotId); return true; });
    if (ok) { setMessage({ tone: 'warning', text: 'Lot rejeté : les notes non validées ont été supprimées.' }); await reloadAll(); }
  };
  const corriger = async (input: NoteCorrection) => {
    if (!editing) return;
    const ok = await action.run(async () => { await noteService.corriger(editing, input); return true; });
    if (ok) { setEditing(null); await notes.reload(); }
  };

  const l = lot.data;
  return {
    lot, erreurs, notes, onglet, setOnglet, message, editing, setEditing, corriger, verifier, valider, rejeter,
    busy: action.running, error: action.error?.message ?? null, clearError: action.clearError, reloadAll,
    peutVerifier: l?.statutLot === 'BROUILLON' && l.statutTraitement !== 'EN_TRAITEMENT' && (notes.data?.length ?? 0) > 0,
    peutValider: l?.statutLot === 'EN_VERIFICATION',
    peutRejeter: l?.statutLot === 'BROUILLON' || l?.statutLot === 'EN_VERIFICATION',
    peutCorriger: l?.statutLot === 'BROUILLON' || l?.statutLot === 'EN_VERIFICATION',
  };
}
