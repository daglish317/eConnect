import { useConnectivity } from '../connectivity/ConnectivityProvider';
import { Banner } from './primitives';

/** UC-E-28 : indicateur de connexion. */
export function ConnectionBanner() {
  const { isOnline } = useConnectivity();
  return isOnline ? null : <Banner tone="warning" message="Vous êtes hors ligne. Certaines fonctions nécessitent une connexion." />;
}
