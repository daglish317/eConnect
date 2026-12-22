import { useEffect, useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { Identifiant } from '../models/Compte';
import { comptesService } from '../services/ComptesService';

export function useCompteDetailViewModel(id: string) {
  const compte = useAsync(() => comptesService.obtenir(id), [id]);
  const [form, setForm] = useState({ nom: '', email: '', matricule: '', programme: '', niveau: '' });
  const [identifiant, setIdentifiant] = useState<Identifiant | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const action = useAction();

  useEffect(() => {
    const c = compte.data;
    if (c) setForm({ nom: c.nom, email: c.email, matricule: c.matricule ?? '', programme: c.programme ?? '', niveau: c.niveau ?? '' });
  }, [compte.data]);

  const enregistrer = async () => {
    if (!compte.data) return;
    setMessage(null);
    const ok = await action.run(async () => { await comptesService.modifier(compte.data!, form); return true; });
    if (ok) { setMessage('Compte mis à jour.'); await compte.reload(); }
  };
  const basculerStatut = async () => {
    if (!compte.data) return;
    setMessage(null);
    const ok = await action.run(async () => { await comptesService.basculerStatut(compte.data!); return true; });
    if (ok) { setMessage(compte.data.statut === 'ACTIF' ? 'Compte désactivé.' : 'Compte activé.'); await compte.reload(); }
  };
  const reinitialiser = async () => {
    if (!compte.data) return;
    setMessage(null);
    const r = await action.run(() => comptesService.reinitialiser(compte.data!));
    if (r) { setIdentifiant(r); await compte.reload(); }
  };

  return { compte, form, setForm, enregistrer, basculerStatut, reinitialiser, identifiant, message, busy: action.running, error: action.error?.message ?? null };
}
