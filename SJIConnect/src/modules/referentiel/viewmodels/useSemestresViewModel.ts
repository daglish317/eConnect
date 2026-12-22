import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { TypeSemestre } from '@/core/types/enums';
import { Semestre } from '../models/Referentiel';
import { referentielService, ValidationFailure } from '../services/ReferentielService';
import { useReferentielOptions } from './useReferentielOptions';

export function useSemestresViewModel() {
  const options = useReferentielOptions();
  const [anneeId, setAnneeId] = useState<string | undefined>();
  const selectedAnneeId = anneeId ?? options.annees[0]?.id;
  const annee = options.annees.find((a) => a.id === selectedAnneeId);
  const semestres = options.semestres.filter((s) => s.anneeAcademiqueId === selectedAnneeId);

  const [form, setForm] = useState<{ type: TypeSemestre; dateDebut: string; dateFin: string }>({ type: 'S1', dateDebut: '', dateFin: '' });
  const [editingId, setEditingId] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const action = useAction();

  const startCreate = () => {
    const libre: TypeSemestre = semestres.some((s) => s.type === 'S1') ? 'S2' : 'S1';
    setForm({ type: libre, dateDebut: annee?.dateDebut ?? '', dateFin: '' });
    setEditingId(undefined); setFieldErrors({}); action.clearError(); setOpen(true);
  };
  const startEdit = (s: Semestre) => {
    setForm({ type: s.type, dateDebut: s.dateDebut, dateFin: s.dateFin });
    setEditingId(s.id); setFieldErrors({}); action.clearError(); setOpen(true);
  };
  const save = async () => {
    if (!selectedAnneeId) return;
    setFieldErrors({});
    const ok = await action.run(async () => {
      try {
        await referentielService.enregistrerSemestre({ ...form, anneeAcademiqueId: selectedAnneeId }, annee, semestres, editingId);
      } catch (e) {
        if (e instanceof ValidationFailure) setFieldErrors(e.fields);
        throw e;
      }
      return true;
    });
    if (ok) { setOpen(false); await options.reload(); }
  };
  const basculerEnCours = async (s: Semestre) => {
    const ok = await action.run(async () => {
      if (s.estEnCours) await referentielService.retirerSemestreEnCours();
      else await referentielService.definirSemestreEnCours(s.id);
      return true;
    });
    if (ok) await options.reload();
  };

  return {
    options, annees: options.annees, anneeId: selectedAnneeId, setAnneeId, semestres, form, setForm, open, close: () => setOpen(false),
    editingId, startCreate, startEdit, save, basculerEnCours, busy: action.running, error: action.error?.message ?? null, fieldErrors,
  };
}
