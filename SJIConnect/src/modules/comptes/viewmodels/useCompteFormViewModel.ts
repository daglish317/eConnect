import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { Identifiant, NouveauCompte } from '../models/Compte';
import { comptesService } from '../services/ComptesService';

const EMPTY: NouveauCompte = { email: '', nom: '', role: 'ETUDIANT', matricule: '', programme: '', niveau: '' };

/** UC-A-04 / UC-A-05 : création d'un compte étudiant, coordonnateur ou administrateur. */
export function useCompteFormViewModel() {
  const [form, setForm] = useState<NouveauCompte>(EMPTY);
  const [identifiant, setIdentifiant] = useState<Identifiant | null>(null);
  const action = useAction();

  const submit = async () => {
    const r = await action.run(() => comptesService.creer(form));
    if (r) setIdentifiant(r);
  };
  return {
    form, setForm, submit, identifiant, saving: action.running, error: action.error?.message ?? null,
    nouveau: () => { setForm(EMPTY); setIdentifiant(null); },
  };
}
