import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { RaisonDeconnexion } from '../models/Profil';
import { authService } from '../services/AuthService';
import { useSession } from './SessionProvider';

const RAISONS: Partial<Record<RaisonDeconnexion, string>> = {
  SESSION_EXPIREE: 'Votre session a expiré. Veuillez vous reconnecter.',
  COMPTE_DESACTIVE: 'Ce compte est désactivé. Contactez l\'administration.',
  COMPTE_INEXISTANT: 'Ce compte n\'existe pas. Contactez l\'administration.',
};

export function useLoginViewModel() {
  const { session, setProfil } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();

  const notice = session.status === 'anonymous' && session.raison ? RAISONS[session.raison] ?? null : null;

  const submit = async () => {
    const profil = await action.run(() => authService.login(email, password));
    if (profil) setProfil(profil);
  };

  return { email, setEmail, password, setPassword, submit, loading: action.running, error: action.error?.message ?? null, notice };
}
