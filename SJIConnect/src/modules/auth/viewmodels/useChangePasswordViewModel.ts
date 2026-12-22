import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { authService } from '../services/AuthService';
import { useProfil, useSession } from './SessionProvider';

export function useChangePasswordViewModel(onDone?: () => void) {
  const profil = useProfil();
  const { refreshProfil } = useSession();
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [success, setSuccess] = useState(false);
  const action = useAction();

  const submit = async () => {
    const ok = await action.run(async () => {
      await authService.changePassword(profil, { actuel: actuel || undefined, nouveau, confirmation });
      await refreshProfil();
      return true;
    });
    if (ok) {
      setSuccess(true);
      setActuel(''); setNouveau(''); setConfirmation('');
      onDone?.();
    }
  };

  return {
    obligatoire: profil.doitChangerMotDePasse,
    actuel, setActuel, nouveau, setNouveau, confirmation, setConfirmation,
    submit, loading: action.running, error: action.error?.message ?? null, success,
  };
}
