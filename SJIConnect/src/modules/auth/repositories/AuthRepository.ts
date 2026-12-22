import { AppError } from '@/core/errors/AppError';
import { mapError } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { TypeActionAudit } from '@/core/types/enums';
import { ProfilUtilisateur } from '../models/Profil';

type UtilisateurRow = {
  id: string; auth_user_id: string; email: string; nom: string; role: ProfilUtilisateur['role'];
  statut: ProfilUtilisateur['statut']; doit_changer_mot_de_passe: boolean; preference_push: boolean;
};

const toProfil = (r: UtilisateurRow): ProfilUtilisateur => ({
  id: r.id, authUserId: r.auth_user_id, email: r.email, nom: r.nom, role: r.role, statut: r.statut,
  doitChangerMotDePasse: r.doit_changer_mot_de_passe, preferencePush: r.preference_push,
});

/** Accès aux données d'authentification (Supabase Auth + table utilisateur). */
export class AuthRepository {
  async isEmailInstitutionnel(email: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('is_email_institutionnel', { p_email: email });
    if (error) throw mapError(error);
    return data === true;
  }

  async signIn(email: string, password: string): Promise<string> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      const mapped = mapError(error);
      if (mapped.code === 'RESEAU') throw mapped;
      throw new AppError('IDENTIFIANTS_INVALIDES', 'Connexion refusée : identifiants incorrects, compte inexistant ou désactivé.', error);
    }
    return data.user.id;
  }

  async verifyPassword(email: string, password: string): Promise<boolean> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error && mapError(error).code === 'RESEAU') throw mapError(error);
    return !error;
  }

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }

  async getSessionUserId(): Promise<string | null> {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  }

  /** Notifie la fin de session (expiration, déconnexion, jeton de rafraîchissement refusé). */
  onSignedOut(callback: () => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') callback();
    });
    return () => data.subscription.unsubscribe();
  }

  async fetchProfil(authUserId: string): Promise<ProfilUtilisateur | null> {
    const { data, error } = await supabase
      .from('utilisateur')
      .select('id, auth_user_id, email, nom, role, statut, doit_changer_mot_de_passe, preference_push')
      .eq('auth_user_id', authUserId)
      .maybeSingle();
    if (error) throw mapError(error);
    return data ? toProfil(data as UtilisateurRow) : null;
  }

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw mapError(error, 'Le mot de passe n\'a pas pu être modifié.');
  }

  async markPasswordChanged(): Promise<void> {
    const { error } = await supabase.rpc('marquer_mot_de_passe_change');
    if (error) throw mapError(error);
  }

  /** Journalisation best-effort des événements de session. */
  async logEvent(type: Extract<TypeActionAudit, 'CONNEXION' | 'DECONNEXION'>): Promise<void> {
    await supabase.rpc('journaliser_evenement', { p_type_action: type });
  }
}

export const authRepository = new AuthRepository();
