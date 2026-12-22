import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { NouveauCompte } from '../models/Compte';
import { comptesService } from '../services/ComptesService';

const EMPTY: NouveauCompte = { email: '', nom: '', role: 'ETUDIANT', matricule: '', programme: '', niveau: '' };

/** UC-A-04 / UC-A-05 : création d'un compte étudiant, coordonnateur ou administrateur. */
export function useCompteFormViewModel() {
  const [form, setForm] = useState<NouveauCompte>(EMPTY);
  const [emailCree, setEmailCree] = useState<string | null>(null);
  const action = useAction();

  const submit = async () => {
    const r = await action.run(() => comptesService.creer(form));
    if (r) setEmailCree(r.email);
  };
  return {
    form, setForm, submit, emailCree, saving: action.running, error: action.error?.message ?? null,
    nouveau: () => { setForm(EMPTY); setEmailCree(null); },
  };
}
