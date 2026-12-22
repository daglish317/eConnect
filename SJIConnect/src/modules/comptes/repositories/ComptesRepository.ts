import { AppError } from '@/core/errors/AppError';
import { mapError, unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { Compte, FiltreComptes, NouveauCompte, PAGE_SIZE, ResultatImportComptes } from '../models/Compte';

type Row = {
  id: string; email: string; nom: string; role: Compte['role']; statut: Compte['statut']; doit_changer_mot_de_passe: boolean;
  lot_creation_id: string | null; etudiant: { matricule: string; programme: string; niveau: string } | { matricule: string; programme: string; niveau: string }[] | null;
};
const SELECT = 'id, email, nom, role, statut, doit_changer_mot_de_passe, lot_creation_id, etudiant(matricule, programme, niveau)';

const toCompte = (r: Row): Compte => {
  const e = Array.isArray(r.etudiant) ? r.etudiant[0] : r.etudiant;
  return {
    id: r.id, email: r.email, nom: r.nom, role: r.role, statut: r.statut, doitChangerMotDePasse: r.doit_changer_mot_de_passe,
    lotCreationId: r.lot_creation_id, matricule: e?.matricule, programme: e?.programme, niveau: e?.niveau,
  };
};

/** Appelle l'Edge Function admin-accounts (API Auth admin côté serveur) et traduit ses erreurs. */
async function appelerFonction<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-accounts', { body });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const payload = await ctx.json();
        if (payload?.error) throw new AppError('REGLE_METIER', String(payload.error), error);
      } catch (e) {
        if (e instanceof AppError) throw e;
      }
    }
    throw mapError(error, 'L\'opération sur le compte a échoué.');
  }
  if (!data?.ok) throw new AppError('REGLE_METIER', data?.error ?? 'L\'opération sur le compte a échoué.');
  return data as T;
}

export class ComptesRepository {
  async lister(filtre: FiltreComptes, page: number): Promise<Compte[]> {
    let q = supabase.from('utilisateur').select(SELECT).order('nom').range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (filtre.role !== 'TOUS') q = q.eq('role', filtre.role);
    if (filtre.statut !== 'TOUS') q = q.eq('statut', filtre.statut);
    const s = filtre.recherche.replace(/[,()%*\\]/g, ' ').trim();
    if (s) q = q.or(`nom.ilike.%${s}%,email.ilike.%${s}%`);
    return (unwrap(await q) as unknown as Row[]).map(toCompte);
  }

  async obtenir(id: string): Promise<Compte> {
    return toCompte(unwrap(await supabase.from('utilisateur').select(SELECT).eq('id', id).single()) as unknown as Row);
  }

  creer = (c: NouveauCompte) =>
    appelerFonction<{ email: string; motDePasseTemporaire: string }>({ action: 'create_account', ...c });
  modifier = (id: string, patch: { nom?: string; email?: string; matricule?: string; programme?: string; niveau?: string }) =>
    appelerFonction<{ ok: true }>({ action: 'update_account', utilisateur_id: id, ...patch });
  definirStatut = (id: string, statut: 'ACTIF' | 'DESACTIVE') =>
    appelerFonction<{ ok: true }>({ action: 'set_status', utilisateur_id: id, statut });
  reinitialiserMotDePasse = (id: string) =>
    appelerFonction<{ motDePasseTemporaire: string }>({ action: 'reset_password', utilisateur_id: id });
  importer = (body: Record<string, unknown>) => appelerFonction<ResultatImportComptes>({ action: 'import_accounts', ...body });
}

export const comptesRepository = new ComptesRepository();
