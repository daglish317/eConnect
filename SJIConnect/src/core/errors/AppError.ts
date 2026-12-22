export type AppErrorCode =
  | 'RESEAU'
  | 'CONNEXION_REQUISE'
  | 'NON_AUTHENTIFIE'
  | 'ACCES_REFUSE'
  | 'COMPTE_NON_INSTITUTIONNEL'
  | 'IDENTIFIANTS_INVALIDES'
  | 'COMPTE_INEXISTANT'
  | 'COMPTE_DESACTIVE'
  | 'VALIDATION'
  | 'DOUBLON'
  | 'REGLE_METIER'
  | 'FICHIER_INVALIDE'
  | 'INTROUVABLE'
  | 'INCONNU';

/** Erreur applicative : message déjà formulé pour l'utilisateur final (en français). */
export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const isAppError = (e: unknown): e is AppError => e instanceof AppError;
