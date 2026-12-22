import { useEffect } from 'react';
import { PushRegistrationService } from '../services/PushRegistrationService';

/** Enregistre le jeton FCM de l'appareil dès que l'espace étudiant s'ouvre. */
export function usePushRegistration(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    void new PushRegistrationService().register().catch(() => undefined);
  }, [enabled]);
}
