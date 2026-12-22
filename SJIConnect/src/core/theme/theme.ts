import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

const light = {
  primary: '#1F4E8C', primaryText: '#FFFFFF', background: '#F4F6FA', surface: '#FFFFFF',
  text: '#14213D', muted: '#5B6577', border: '#DDE3EE',
  success: '#1B7F4B', successBg: '#E3F4EA', warning: '#9A6200', warningBg: '#FFF1D6',
  danger: '#B3261E', dangerBg: '#FBE4E2', info: '#1F4E8C', infoBg: '#E4ECF8',
};
export type Palette = typeof light;
const dark: Palette = {
  primary: '#6FA3E8', primaryText: '#0B1B33', background: '#0E141F', surface: '#18202E',
  text: '#EEF2F9', muted: '#9AA6BA', border: '#2A3548',
  success: '#59C98A', successBg: '#12301F', warning: '#F0B84B', warningBg: '#35280D',
  danger: '#FF8A80', dangerBg: '#3A1714', info: '#8DB7F2', infoBg: '#14263F',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 12, lg: 16 } as const;

/** Permet à un écran (ex. connexion) d'imposer sa propre palette à tous les composants UI. */
export const ThemeOverrideContext = createContext<Palette | null>(null);

export const useTheme = (): Palette => {
  const override = useContext(ThemeOverrideContext);
  const scheme = useColorScheme();
  return override ?? (scheme === 'dark' ? dark : light);
};
