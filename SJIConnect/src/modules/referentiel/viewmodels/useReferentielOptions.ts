import { useAsync } from '@/core/hooks/useAsync';
import { referentielService } from '../services/ReferentielService';

/** Années et semestres pour alimenter les sélecteurs des écrans (référentiel, imports, publications). */
export function useReferentielOptions() {
  const annees = useAsync(() => referentielService.listAnnees(), []);
  const semestres = useAsync(() => referentielService.listSemestres(), []);
  return {
    annees: annees.data ?? [],
    semestres: semestres.data ?? [],
    loading: annees.loading || semestres.loading,
    error: annees.error ?? semestres.error,
    reload: async () => { await Promise.all([annees.reload(), semestres.reload()]); },
  };
}
