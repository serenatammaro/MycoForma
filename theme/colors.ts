import { useColorScheme } from 'react-native';

export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  border: string;
  warningBg: string;
  warningText: string;
  draftBg: string;
  draftText: string;
}

/** Forest green, sage, cream and earthy neutrals. Text contrast ≥ 4.5:1 on its background. */
export const light: Palette = {
  background: '#F6F1E4', // cream
  surface: '#FFFCF4',
  surfaceAlt: '#E7EBDD', // pale sage
  text: '#1F2A1F',
  textMuted: '#4E5A4A',
  primary: '#2F4A34', // forest green
  onPrimary: '#FFFCF4',
  accent: '#7E9A73', // sage
  border: '#C9C2AE',
  warningBg: '#F3E3C7',
  warningText: '#5A3A12',
  draftBg: '#EFD9D0',
  draftText: '#6B2A16',
};

export const dark: Palette = {
  background: '#141A15',
  surface: '#1D251E',
  surfaceAlt: '#263127',
  text: '#EEE9DA',
  textMuted: '#B8B3A3',
  primary: '#9CBF8E',
  onPrimary: '#122014',
  accent: '#7E9A73',
  border: '#3B473B',
  warningBg: '#3A2E1C',
  warningText: '#F1D9AE',
  draftBg: '#3F2620',
  draftText: '#F4C7B6',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 14, lg: 20 };
export const font = { body: 18, small: 15, question: 26, title: 30, button: 19 };
/** Minimum touch target (outdoor use, gloves). */
export const TOUCH = 56;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
