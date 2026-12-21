import { useCallback, useEffect, useRef, useState } from 'react';
import { AppError } from '../errors/AppError';
import { mapError } from '../errors/mapError';

export type AsyncState<T> = {
  data: T | undefined;
  loading: boolean;
  error: AppError | null;
  reload: () => Promise<void>;
};

/** Charge une ressource asynchrone (cycle loading / data / error) — brique de base des ViewModels. */
export function useAsync<T>(loader: () => Promise<T>, deps: readonly unknown[]): AsyncState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const seq = useRef(0);
  const loaderRef = useRef(loader);
  // Mise à jour de la référence après le rendu (jamais pendant), avant l'effet de chargement.
  useEffect(() => { loaderRef.current = loader; });

  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const result = await loaderRef.current();
      if (id === seq.current) {
        setData(result);
        setError(null);
      }
    } catch (e) {
      if (id === seq.current) setError(mapError(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void reload(); }, deps);
  return { data, loading, error, reload };
}

export type ActionState = {
  running: boolean;
  error: AppError | null;
  clearError: () => void;
  /** Exécute une action ; renvoie son résultat, ou undefined en cas d'erreur (stockée dans `error`). */
  run: <R>(action: () => Promise<R>) => Promise<R | undefined>;
};

/** Exécute une commande (création, suppression, RPC…) avec suivi de l'état. */
export function useAction(): ActionState {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const run = useCallback(async <R,>(action: () => Promise<R>): Promise<R | undefined> => {
    setRunning(true);
    setError(null);
    try {
      return await action();
    } catch (e) {
      setError(mapError(e));
      return undefined;
    } finally {
      setRunning(false);
    }
  }, []);
  return { running, error, clearError: () => setError(null), run };
}
