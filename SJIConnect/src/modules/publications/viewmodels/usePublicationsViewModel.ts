import { useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { EtatSemestre } from '../models/Publication';
import { publicationService } from '../services/PublicationService';

export function usePublicationsViewModel() {
  const etats = useAsync(() => publicationService.listerEtats(), []);
  const [retrait, setRetrait] = useState<EtatSemestre | null>(null);
  const [motif, setMotif] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const action = useAction();

  const publier = async (e: EtatSemestre) => {
    setMessage(null);
    const ok = await action.run(async () => { await publicationService.publier(e); return true; });
    if (ok) { setMessage('Résultats publiés : les étudiants concernés sont notifiés.'); await etats.reload(); }
  };
  const ouvrirRetrait = (e: EtatSemestre) => { setMotif(''); action.clearError(); setRetrait(e); };
  const confirmerRetrait = async () => {
    if (!retrait) return;
    const ok = await action.run(async () => { await publicationService.retirer(retrait, motif); return true; });
    if (ok) { setRetrait(null); setMessage('Publication retirée : les résultats ne sont plus visibles des étudiants.'); await etats.reload(); }
  };

  return { etats, publier, retrait, ouvrirRetrait, fermerRetrait: () => setRetrait(null), motif, setMotif, confirmerRetrait, message, busy: action.running, error: action.error?.message ?? null };
}
