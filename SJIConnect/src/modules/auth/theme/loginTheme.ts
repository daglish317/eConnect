import { Palette } from '@/core/theme/theme';

/** Palette fixe de l'écran de connexion (fond clair de la maquette), indépendante du thème système. */
export const loginPalette = {
  brand: '#6D28D9',
  onBrand: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#1E1B2E',
  muted: '#5B6577',
  fieldBg: '#F6F5FB',
  border: '#E5E1EF',
};

/** Palette appliquée aux composants du cours (Text, TextField, Banner, Badge…) via ThemeOverrideContext. */
export const loginTheme: Palette = {
  primary: loginPalette.brand,
  primaryText: loginPalette.onBrand,
  background: loginPalette.surface,
  surface: loginPalette.surface,
  text: loginPalette.ink,
  muted: loginPalette.muted,
  border: loginPalette.border,
  success: '#1B7F4B',
  successBg: '#E3F4EA',
  warning: '#9A6200',
  warningBg: '#FFF1D6',
  danger: '#B3261E',
  dangerBg: '#FBE4E2',
  info: loginPalette.brand,
  infoBg: '#F1EAFE',
};

export type LoginPalette = typeof loginPalette;

export const useLoginPalette = (): LoginPalette => loginPalette;
