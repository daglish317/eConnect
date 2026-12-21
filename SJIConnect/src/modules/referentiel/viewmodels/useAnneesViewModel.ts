import { useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { AnneeAcademique } from '../models/Referentiel';
import { referentielService, ValidationFailure } from '../services/ReferentielService';

const EMPTY = { libelle: '', dateDebut: '', dateFin: '' };

export function useAnneesViewModel() {
  const list = useAsync(() => referentielService.listAnnees(), []);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const action = useAction();

  const startCreate = () => { setForm(EMPTY); setEditingId(undefined); setFieldErrors({}); action.clearError(); setOpen(true); };
  const startEdit = (a: AnneeAcademique) => {
    setForm({ libelle: a.libelle, dateDebut: a.dateDebut, dateFin: a.dateFin });
    setEditingId(a.id); setFieldErrors({}); action.clearError(); setOpen(true);
  };
  const save = async () => {
    setFieldErrors({});
    const ok = await action.run(async () => {
      try { await referentielService.enregistrerAnnee(form, editingId); } catch (e) {
        if (e instanceof ValidationFailure) setFieldErrors(e.fields);
        throw e;
      }
      return true;
    });
    if (ok) { setOpen(false); await list.reload(); }
  };

  return { list, form, setForm, editingId, open, close: () => setOpen(false), startCreate, startEdit, save, saving: action.running, error: action.error?.message ?? null, fieldErrors };
}
