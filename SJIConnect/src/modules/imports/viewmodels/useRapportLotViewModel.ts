import { useAsync } from '@/core/hooks/useAsync';
import { importNotesService } from '../services/ImportNotesService';

/** UC-C-08 / rapport d'un lot (notes ou comptes) : statistiques et erreurs détectées. */
export function useRapportLotViewModel(lotId: string) {
  const lot = useAsync(() => importNotesService.obtenirLot(lotId), [lotId]);
  const erreurs = useAsync(() => importNotesService.listerErreurs(lotId), [lotId]);
  return { lot, erreurs, reload: async () => { await Promise.all([lot.reload(), erreurs.reload()]); } };
}
