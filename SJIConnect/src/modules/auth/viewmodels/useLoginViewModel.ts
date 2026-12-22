import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { RaisonDeconnexion } from '../models/Profil';
import { authService } from '../services/AuthService';
import { isEmailFormatValid } from '../services/passwordPolicy';
import { useSession } from './SessionProvider';

const RAISONS: Partial<Record<RaisonDeconnexion, string>> = {
  SESSION_EXPIREE: 'Votre session a expiré. Veuillez vous reconnecter.',
  COMPTE_DESACTIVE: 'Ce compte est désactivé. Contactez l\'administration.',
  COMPTE_INEXISTANT: 'Ce compte n\'existe pas. Contactez l\'administration.',
};

type FieldErrors = { email?: string; password?: string };

export function useLoginViewModel() {
  const { session, setProfil } = useSession();
  const [email, setEmailState] = useState('');
  const [password, setPasswordState] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const action = useAction();

  const notice = session.status === 'anonymous' && session.raison ? RAISONS[session.raison] ?? null : null;

  const setEmail = (value: string) => {
    setEmailState(value);
    setFieldErrors((current) => ({ ...current, email: undefined }));
    action.clearError();
  };

  const setPassword = (value: string) => {
    setPasswordState(value);
    setFieldErrors((current) => ({ ...current, password: undefined }));
    action.clearError();
  };

  const submit = async () => {
    const nextErrors: FieldErrors = {};
    if (!email.trim()) nextErrors.email = 'Saisissez votre e-mail institutionnel.';
    else if (!isEmailFormatValid(email)) nextErrors.email = 'Adresse e-mail invalide.';
    if (!password) nextErrors.password = 'Saisissez votre mot de passe.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const profil = await action.run(() => authService.login(email, password));
    if (profil) setProfil(profil);
  };

  return {
    email, setEmail, password, setPassword, fieldErrors, submit,
    loading: action.running, error: action.error?.message ?? null, notice,
  };
}
