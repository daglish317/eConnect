import { AppError } from '@/core/errors/AppError';
import { KeyValueStore } from '@/core/storage/KeyValueStore';
import { ProfilUtilisateur, RaisonDeconnexion } from '../models/Profil';
import { AuthRepository, authRepository } from '../repositories/AuthRepository';
import { isEmailFormatValid, validateNewPassword } from './passwordPolicy';

const PROFIL_CACHE_KEY = 'sji:profil:v1';

export type RestoreResult =
  | { ok: true; profil: ProfilUtilisateur; horsLigne: boolean }
  | { ok: false; raison?: RaisonDeconnexion };

/** Règles métier d'authentification (RG-01, RG-04) — indépendantes de l'interface. */
export class AuthService {
  constructor(private readonly repo: AuthRepository = authRepository) {}

  /** Charge le profil et refuse les comptes inexistants ou désactivés (UC-E-03). */
  private async chargerProfilActif(authUserId: string): Promise<ProfilUtilisateur> {
    const profil = await this.repo.fetchProfil(authUserId);
    if (!profil) {
      await this.repo.signOut();
      throw new AppError('COMPTE_INEXISTANT', 'Ce compte n\'existe pas dans SJI Connect. Contactez l\'administration.');
    }
    if (profil.statut !== 'ACTIF') {
      await this.repo.signOut();
      throw new AppError('COMPTE_DESACTIVE', 'Ce compte est désactivé. Contactez l\'administration.');
    }
    return profil;
  }

  async login(emailInput: string, password: string): Promise<ProfilUtilisateur> {
    const email = emailInput.trim().toLowerCase();
    if (!email || !password) throw new AppError('VALIDATION', 'Saisissez votre e-mail institutionnel et votre mot de passe.');
    if (!isEmailFormatValid(email)) throw new AppError('VALIDATION', 'Adresse e-mail invalide.');
    // UC-E-02 : refus avant tout appel d'authentification si le domaine n'est pas institutionnel.
    if (!(await this.repo.isEmailInstitutionnel(email))) {
      throw new AppError('COMPTE_NON_INSTITUTIONNEL', 'Utilisez votre adresse e-mail institutionnelle pour vous connecter.');
    }
    const authUserId = await this.repo.signIn(email, password);
    const profil = await this.chargerProfilActif(authUserId);
    await KeyValueStore.set(PROFIL_CACHE_KEY, profil);
    void this.repo.logEvent('CONNEXION').catch(() => undefined);
    return profil;
  }

  /** Restauration au démarrage ; en l'absence de réseau, bascule sur le profil mis en cache (consultation hors ligne). */
  async restore(): Promise<RestoreResult> {
    const authUserId = await this.repo.getSessionUserId();
    if (!authUserId) return { ok: false };
    try {
      const profil = await this.chargerProfilActif(authUserId);
      await KeyValueStore.set(PROFIL_CACHE_KEY, profil);
      return { ok: true, profil, horsLigne: false };
    } catch (e) {
      if (e instanceof AppError && e.code === 'RESEAU') {
        const cached = await KeyValueStore.get<ProfilUtilisateur>(PROFIL_CACHE_KEY);
        if (cached && cached.authUserId === authUserId) return { ok: true, profil: cached, horsLigne: true };
        return { ok: false };
      }
      if (e instanceof AppError && (e.code === 'COMPTE_DESACTIVE' || e.code === 'COMPTE_INEXISTANT')) return { ok: false, raison: e.code };
      return { ok: false, raison: 'SESSION_EXPIREE' };
    }
  }

  async refreshProfil(authUserId: string): Promise<ProfilUtilisateur> {
    const profil = await this.chargerProfilActif(authUserId);
    await KeyValueStore.set(PROFIL_CACHE_KEY, profil);
    return profil;
  }

  async logout(): Promise<void> {
    await this.repo.logEvent('DECONNEXION').catch(() => undefined);
    await this.repo.signOut();
    await KeyValueStore.remove(PROFIL_CACHE_KEY);
  }

  /**
   * UC-E-30 / UC-C-27 / UC-A-14 : changement du mot de passe.
   * Le mot de passe actuel est exigé pour un changement volontaire ; il ne l'est pas pour le
   * changement obligatoire (RG-04), la session venant d'être ouverte avec le mot de passe temporaire.
   */
  async changePassword(
    profil: ProfilUtilisateur,
    input: { nouveau: string; confirmation: string; actuel?: string },
  ): Promise<void> {
    const message = validateNewPassword(input.nouveau, input.confirmation, input.actuel);
    if (message) throw new AppError('VALIDATION', message);
    if (!profil.doitChangerMotDePasse) {
      if (!input.actuel) throw new AppError('VALIDATION', 'Saisissez votre mot de passe actuel.');
      if (!(await this.repo.verifyPassword(profil.email, input.actuel))) {
        throw new AppError('IDENTIFIANTS_INVALIDES', 'Le mot de passe actuel est incorrect.');
      }
    }
    await this.repo.updatePassword(input.nouveau);
    await this.repo.markPasswordChanged();
  }

  onSignedOut(callback: () => void): () => void {
    return this.repo.onSignedOut(callback);
  }
}

export const authService = new AuthService();
