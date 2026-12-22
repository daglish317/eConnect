import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ProfilUtilisateur, SessionState } from '../models/Profil';
import { authService } from '../services/AuthService';
import { PushRegistrationService } from '@/modules/appareils/services/PushRegistrationService';
import { KeyValueStore } from '@/core/storage/KeyValueStore';

type SessionContextValue = {
  session: SessionState;
  /** Établit la session après une connexion réussie. */
  setProfil: (p: ProfilUtilisateur) => void;
  refreshProfil: () => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<SessionContextValue | null>(null);

/** ViewModel de session : état global d'authentification, expiration (UC-E-27) et déconnexion (UC-E-04). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: 'loading' });
  const manualLogout = useRef(false);
  const authenticated = useRef(false);

  useEffect(() => {
    let alive = true;
    void authService.restore().then((r) => {
      if (!alive) return;
      authenticated.current = r.ok;
      setSession(r.ok ? { status: 'authenticated', profil: r.profil, horsLigne: r.horsLigne } : { status: 'anonymous', raison: r.raison });
    });
    const off = authService.onSignedOut(() => {
      if (!authenticated.current) return;
      authenticated.current = false;
      // UC-E-27 : une fin de session non demandée renvoie vers la reconnexion avec explication.
      setSession({ status: 'anonymous', raison: manualLogout.current ? 'MANUELLE' : 'SESSION_EXPIREE' });
      manualLogout.current = false;
    });
    return () => { alive = false; off(); };
  }, []);

  const setProfil = useCallback((profil: ProfilUtilisateur) => {
    authenticated.current = true;
    setSession({ status: 'authenticated', profil, horsLigne: false });
  }, []);

  const refreshProfil = useCallback(async () => {
    if (session.status !== 'authenticated') return;
    const profil = await authService.refreshProfil(session.profil.authUserId);
    setSession({ status: 'authenticated', profil, horsLigne: false });
  }, [session]);

  const logout = useCallback(async () => {
    manualLogout.current = true;
    await new PushRegistrationService().unregister().catch(() => undefined);
    await KeyValueStore.removeByPrefix('sji:resultats:'); // aucune donnée d'étudiant ne survit à la déconnexion
    await authService.logout();
    authenticated.current = false;
    setSession({ status: 'anonymous', raison: 'MANUELLE' });
    manualLogout.current = false;
  }, []);

  const value = useMemo(() => ({ session, setProfil, refreshProfil, logout }), [session, setProfil, refreshProfil, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession doit être utilisé sous <SessionProvider>.');
  return v;
}

/** Profil de l'utilisateur connecté (les écrans protégés l'exigent). */
export function useProfil(): ProfilUtilisateur {
  const { session } = useSession();
  if (session.status !== 'authenticated') throw new Error('Aucun utilisateur connecté.');
  return session.profil;
}
