import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppError } from '@/core/errors/AppError';
import { mapError } from '@/core/errors/mapError';
import { useConnectivity } from '@/core/connectivity/ConnectivityProvider';
import { useProfil } from '@/modules/auth/viewmodels/SessionProvider';
import { ResultatsCharges } from '../models/Resultats';
import { resultatsService } from '../services/ResultatsService';

type Ctx = {
  charges: ResultatsCharges | null;
  loading: boolean;
  error: AppError | null;
  /** UC-E-25 : synchronisation manuelle. */
  synchroniser: () => Promise<void>;
};
const ResultatsContext = createContext<Ctx | null>(null);

/** ViewModel partagé de l'espace étudiant : un seul chargement/synchronisation pour tous les écrans de résultats. */
export function ResultatsProvider({ children }: { children: ReactNode }) {
  const profil = useProfil();
  const { isOnline } = useConnectivity();
  const [charges, setCharges] = useState<ResultatsCharges | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const wasOnline = useRef<boolean | null>(null);

  const synchroniser = useCallback(async () => {
    setLoading(true);
    try {
      setCharges(await resultatsService.charger(profil.id, isOnline));
      setError(null);
    } catch (e) {
      setError(mapError(e));
    } finally {
      setLoading(false);
    }
  }, [profil.id, isOnline]);

  // Chargement initial, puis nouvelle synchronisation au retour de la connexion.
  useEffect(() => {
    if (wasOnline.current === null || (isOnline && wasOnline.current === false)) void synchroniser();
    wasOnline.current = isOnline;
  }, [isOnline, synchroniser]);

  const value = useMemo(() => ({ charges, loading, error, synchroniser }), [charges, loading, error, synchroniser]);
  return <ResultatsContext.Provider value={value}>{children}</ResultatsContext.Provider>;
}

export function useResultats(): Ctx {
  const v = useContext(ResultatsContext);
  if (!v) throw new Error('useResultats doit être utilisé sous <ResultatsProvider>.');
  return v;
}
