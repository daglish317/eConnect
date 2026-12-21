import { useAsync } from '@/core/hooks/useAsync';
import { importNotesService } from '../services/ImportNotesService';

/** UC-C-23 : historique des importations de notes. */
export function useLotsViewModel() {
  return useAsync(() => importNotesService.listerLots(), []);
}
