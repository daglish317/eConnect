import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { useProfil, useSession } from '@/modules/auth/viewmodels/SessionProvider';
import { notificationService } from '../services/NotificationService';

export function usePreferencesViewModel() {
  const profil = useProfil();
  const { refreshProfil } = useSession();
  const [pushActive, setPushActive] = useState(profil.preferencePush);
  const action = useAction();

  const basculer = async (value: boolean) => {
    const previous = pushActive;
    setPushActive(value);
    const ok = await action.run(async () => {
      await notificationService.definirPreferencePush(value);
      await refreshProfil();
      return true;
    });
    if (!ok) setPushActive(previous);
  };
  return { pushActive, basculer, busy: action.running, error: action.error?.message ?? null };
}
