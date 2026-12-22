import { useCallback, useEffect, useRef, useState } from 'react';
import { AppError } from '@/core/errors/AppError';
import { mapError } from '@/core/errors/mapError';
import { TypeActionAudit } from '@/core/types/enums';
import { EntreeAudit } from '../models/Audit';
import { auditService, PAGE_SIZE } from '../services/AuditService';

/** Liste paginée du journal pour un ensemble de types d'action (null = tous les types visibles). */
export function useAuditViewModel(types: TypeActionAudit[] | null) {
  const [entries, setEntries] = useState<EntreeAudit[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const seq = useRef(0);
  const key = types ? types.join(',') : '*';

  const load = useCallback(async (nextPage: number, replace: boolean) => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const rows = await auditService.lister(types, nextPage);
      if (id !== seq.current) return;
      setEntries((prev) => (replace ? rows : [...prev, ...rows]));
      setPage(nextPage);
      setHasMore(rows.length === PAGE_SIZE);
      setError(null);
    } catch (e) {
      if (id === seq.current) setError(mapError(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { void load(0, true); }, [load]);

  return {
    entries, loading, error, hasMore,
    reload: () => load(0, true),
    loadMore: () => (hasMore && !loading ? load(page + 1, false) : Promise.resolve()),
  };
}
