import { useMemo, useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { normalizeText } from '@/core/utils/format';
import { Matiere } from '../models/Referentiel';
import { referentielService, ValidationFailure } from '../services/ReferentielService';

const EMPTY = { code: '', intitule: '', credits: '' };

export function useMatieresViewModel() {
  const list = useAsync(() => referentielService.listMatieres(), []);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const action = useAction();

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return (list.data ?? []).filter((m) => !q || normalizeText(`${m.code} ${m.intitule}`).includes(q));
  }, [list.data, query]);

  const startCreate = () => { setForm(EMPTY); setEditingId(undefined); setFieldErrors({}); action.clearError(); setOpen(true); };
  const startEdit = (m: Matiere) => {
    setForm({ code: m.code, intitule: m.intitule, credits: String(m.credits) });
    setEditingId(m.id); setFieldErrors({}); action.clearError(); setOpen(true);
  };
  const save = async () => {
    setFieldErrors({});
    const ok = await action.run(async () => {
      try { await referentielService.enregistrerMatiere(form, editingId); } catch (e) {
        if (e instanceof ValidationFailure) setFieldErrors(e.fields);
        throw e;
      }
      return true;
    });
    if (ok) { setOpen(false); await list.reload(); }
  };

  return { list, matieres: filtered, query, setQuery, form, setForm, open, close: () => setOpen(false), editingId, startCreate, startEdit, save, saving: action.running, error: action.error?.message ?? null, fieldErrors };
}
