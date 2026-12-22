import { AppError } from './AppError';

type SupabaseLikeError = { message?: string; code?: string; status?: number; details?: string | null };

const NETWORK_RE = /network request failed|failed to fetch|network error|timeout|fetch failed/i;

/**
 * Traduit une erreur Supabase / réseau en AppError.
 * Les messages levés par les règles métier SQL (RAISE EXCEPTION, code P0001) sont déjà en français
 * et sont conservés tels quels.
 */
export function mapError(error: unknown, fallback = 'Une erreur est survenue. Veuillez réessayer.'): AppError {
  if (error instanceof AppError) return error;
  const e = (error ?? {}) as SupabaseLikeError;
  const message = e.message ?? (typeof error === 'string' ? error : '');

  if (NETWORK_RE.test(message)) {
    return new AppError('RESEAU', 'Connexion Internet indisponible. Vérifiez votre réseau.', error);
  }
  switch (e.code) {
    case '42501':
    case 'PGRST301':
      return new AppError('ACCES_REFUSE', 'Accès refusé : vous n\'avez pas les droits pour cette opération.', error);
    case '23505':
      return new AppError('DOUBLON', 'Cette valeur existe déjà (doublon refusé).', error);
    case '23503':
      return new AppError('REGLE_METIER', 'Opération impossible : des données liées existent.', error);
    case '23514':
      return new AppError('VALIDATION', 'Une valeur saisie ne respecte pas les contraintes attendues.', error);
    case 'P0001':
      return new AppError('REGLE_METIER', message || fallback, error);
    default:
  }
  if (/permission denied|row-level security/i.test(message)) {
    return new AppError('ACCES_REFUSE', 'Accès refusé : vous n\'avez pas les droits pour cette opération.', error);
  }
  if (/jwt expired|invalid jwt|not authenticated/i.test(message)) {
    return new AppError('NON_AUTHENTIFIE', 'Votre session a expiré. Veuillez vous reconnecter.', error);
  }
  return new AppError('INCONNU', message || fallback, error);
}

/** Déballe une réponse PostgREST : renvoie `data` ou lève une AppError. */
export function unwrap<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw mapError(res.error);
  return res.data as T;
}
