import { useCallback, useEffect, useRef, useState } from 'react';
import { AppError } from '@/core/errors/AppError';
import { mapError } from '@/core/errors/mapError';
import { Compte, FiltreComptes, PAGE_SIZE } from '../models/Compte';
import { comptesService } from '../services/ComptesService';

/** UC-A-08 : consulter et filtrer les comptes (rôle, statut, recherche), avec pagination. */
export function useComptesViewModel() {
  const [filtre, setFiltre] = useState<FiltreComptes>({ role: 'TOUS', statut: 'TOUS', recherche: '' });
  const [recherche, setRecherche] = useState('');
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (f: FiltreComptes, p: number, replace: boolean) => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const rows = await comptesService.lister(f, p);
      if (id !== seq.current) return;
      setComptes((prev) => (replace ? rows : [...prev, ...rows]));
      setPage(p); setHasMore(rows.length === PAGE_SIZE); setError(null);
    } catch (e) {
      if (id === seq.current) setError(mapError(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => { void load(filtre, 0, true); }, [filtre, load]);
  // Recherche différée pour limiter les appels réseau.
  useEffect(() => {
    const t = setTimeout(() => setFiltre((f) => (f.recherche === recherche ? f : { ...f, recherche })), 350);
    return () => clearTimeout(t);
  }, [recherche]);

  return {
    comptes, filtre, setFiltre, recherche, setRecherche, loading, error: error?.message ?? null, hasMore,
    reload: () => load(filtre, 0, true), loadMore: () => (hasMore && !loading ? load(filtre, page + 1, false) : Promise.resolve()),
  };
}
