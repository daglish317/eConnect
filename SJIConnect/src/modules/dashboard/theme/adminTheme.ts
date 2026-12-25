import { Palette } from '@/core/theme/theme';
import { loginTheme } from '@/modules/auth/theme/loginTheme';

/** Palette claire de l'espace administrateur (maquettes Tableau de bord / Comptes / Audit / Paramètres). */
export const adminPalette = {
  brand: '#6D28D9',
  brandSoft: '#F0EAFE',
  background: '#F6F5FB',
  surface: '#FFFFFF',
  ink: '#1E1B2E',
  muted: '#5F5B73',
  border: '#E5E1EF',
  success: '#1B7F4B',
  successBg: '#EAF7EE',
  danger: '#B3261E',
  dangerBg: '#FFF0F0',
};

/** Appliquée via ThemeOverrideContext à tous les composants du cours dans l'espace administrateur. */
export const adminTheme: Palette = {
  ...loginTheme,
  primary: adminPalette.brand,
  primaryText: '#FFFFFF',
  background: adminPalette.background,
  surface: adminPalette.surface,
  text: adminPalette.ink,
  muted: adminPalette.muted,
  border: adminPalette.border,
  success: adminPalette.success,
  successBg: adminPalette.successBg,
  danger: adminPalette.danger,
  dangerBg: adminPalette.dangerBg,
  infoBg: adminPalette.brandSoft,
};
