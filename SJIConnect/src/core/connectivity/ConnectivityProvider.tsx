import NetInfo from '@react-native-community/netinfo';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

type Connectivity = { isOnline: boolean };
const Ctx = createContext<Connectivity>({ isOnline: true });

/** UC-E-28 : état de la connexion Internet, disponible pour tous les écrans. */
export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const [isOnline, setOnline] = useState(true);
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((s) => {
      setOnline(Boolean(s.isConnected) && s.isInternetReachable !== false);
    });
    return unsubscribe;
  }, []);
  const value = useMemo(() => ({ isOnline }), [isOnline]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useConnectivity = (): Connectivity => useContext(Ctx);
