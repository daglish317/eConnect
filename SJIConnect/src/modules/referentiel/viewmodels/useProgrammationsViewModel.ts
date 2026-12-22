import { useMemo, useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { referentielService } from '../services/ReferentielService';
import { useReferentielOptions } from './useReferentielOptions';

export function useProgrammationsViewModel() {
  const options = useReferentielOptions();
  const matieres = useAsync(() => referentielService.listMatieres(), []);
  const [semestreId, setSemestreId] = useState<string | undefined>();
  const selected = semestreId ?? options.semestres.find((s) => s.estEnCours)?.id ?? options.semestres[0]?.id;
  const programmations = useAsync(
    () => (selected ? referentielService.listProgrammations(selected) : Promise.resolve([])),
    [selected],
  );
  const [matiereId, setMatiereId] = useState<string | undefined>();
  const action = useAction();

  const programmees = new Set((programmations.data ?? []).filter((p) => p.statut === 'ACTIVE').map((p) => p.matiereId));
  const disponibles = useMemo(
    () => (matieres.data ?? []).filter((m) => !programmees.has(m.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matieres.data, programmations.data],
  );

  const programmer = async () => {
    const m = matieres.data?.find((x) => x.id === matiereId);
    if (!m || !selected) return;
    const ok = await action.run(async () => { await referentielService.programmer(m, selected); return true; });
    if (ok) { setMatiereId(undefined); await programmations.reload(); }
  };
  const retirer = async (id: string) => {
    const ok = await action.run(async () => { await referentielService.retirerProgrammation(id); return true; });
    if (ok) await programmations.reload();
  };

  return {
    options, semestreId: selected, setSemestreId, programmations, disponibles, matiereId, setMatiereId,
    programmer, retirer, busy: action.running, error: action.error?.message ?? null,
  };
}
