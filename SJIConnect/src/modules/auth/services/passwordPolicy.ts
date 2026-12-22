export const MIN_PASSWORD_LENGTH = 8;

/** Règles de mot de passe côté application (Supabase Auth reste l'autorité). Renvoie un message ou null. */
export function validateNewPassword(password: string, confirmation: string, current?: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Le mot de passe doit contenir au moins une lettre et un chiffre.';
  if (password !== confirmation) return 'La confirmation ne correspond pas au nouveau mot de passe.';
  if (current !== undefined && password === current) return 'Le nouveau mot de passe doit être différent de l\'actuel.';
  return null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmailFormatValid = (email: string): boolean => EMAIL_RE.test(email.trim());
