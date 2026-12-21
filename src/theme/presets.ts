import { vars } from 'nativewind';

import type { AccentPresetId, ResolvedScheme } from '@/src/features/settings/types';
import {
  adjustHexBrightness,
  getLightModeAccentFg,
  getOnAccentColor,
  hexToRgbTriplet,
  normalizeHex,
} from '@/src/theme/colorMath';

export interface AccentPreset {
  id: Exclude<AccentPresetId, 'custom'>;
  name: string;
  hex: string;
  lightFg: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'lime', name: 'Acid Lime', hex: '#D2FF57', lightFg: '#4D7C0F' },
  { id: 'blue', name: 'Azul Eléctrico', hex: '#3B82F6', lightFg: '#2563EB' },
  { id: 'emerald', name: 'Esmeralda', hex: '#10B981', lightFg: '#059669' },
  { id: 'coral', name: 'Coral', hex: '#FF6B4A', lightFg: '#D94826' },
  { id: 'violet', name: 'Violeta', hex: '#8B5CF6', lightFg: '#7C3AED' },
  { id: 'amber', name: 'Ámbar', hex: '#F59E0B', lightFg: '#B45309' },
  { id: 'cyan', name: 'Cian', hex: '#06B6D4', lightFg: '#0E7490' },
  { id: 'rose', name: 'Rosa', hex: '#EC4899', lightFg: '#DB2777' },
];

export const DEFAULT_ACCENT_HEX = '#D2FF57';

export interface BasePalette {
  canvas: string;
  surface: string;
  surfaceElevated: string;
  borderSubtle: string;
  tabBarBg: string;
  tabBarBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
}

export const DARK_PALETTE: BasePalette = {
  canvas: '#0D0E10',
  surface: '#191A1F',
  surfaceElevated: '#22242A',
  borderSubtle: '#2A2C34',
  tabBarBg: '#141519',
  tabBarBorder: '#23252C',
  textPrimary: '#FFFFFF',
  textSecondary: '#8E929B',
  textMuted: '#636770',
};

export const LIGHT_PALETTE: BasePalette = {
  canvas: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceElevated: '#EEF0F4',
  borderSubtle: '#E2E5EC',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#E5E7EB',
  textPrimary: '#111318',
  textSecondary: '#5C616E',
  textMuted: '#8A909E',
};

export interface ThemeColors extends BasePalette {
  accent: string;
  accentPressed: string;
  accentFg: string;
  onAccent: '#0D0E10' | '#FFFFFF';
  // Fixed semantic colors preserved across themes
  water: string;
  protein: string;
  carbs: string;
  fat: string;
  danger: string;
}

export function resolveAccentHex(
  accentPreset: AccentPresetId,
  customAccentHex: string | null
): { hex: string; lightFg: string } {
  if (accentPreset === 'custom') {
    const normalized = customAccentHex ? normalizeHex(customAccentHex) : null;
    const hex = normalized ?? DEFAULT_ACCENT_HEX;
    return { hex, lightFg: getLightModeAccentFg(hex) };
  }

  const found = ACCENT_PRESETS.find((p) => p.id === accentPreset) ?? ACCENT_PRESETS[0];
  return { hex: found.hex, lightFg: found.lightFg };
}

export function resolveThemeColors(
  scheme: ResolvedScheme,
  accentPreset: AccentPresetId,
  customAccentHex: string | null
): { colors: ThemeColors; themeVars: ReturnType<typeof vars> } {
  const base = scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const { hex: accent, lightFg } = resolveAccentHex(accentPreset, customAccentHex);
  const accentPressed = adjustHexBrightness(accent, 0.88);
  const accentFg = scheme === 'dark' ? accent : lightFg;
  const onAccent = getOnAccentColor(accent);

  const colors: ThemeColors = {
    ...base,
    accent,
    accentPressed,
    accentFg,
    onAccent,
    water: scheme === 'dark' ? '#60A5FA' : '#2563EB',
    protein: scheme === 'dark' ? '#38BDF8' : '#0284C7',
    carbs: scheme === 'dark' ? '#FBBF24' : '#D97706',
    fat: scheme === 'dark' ? '#FB7185' : '#E11D48',
    danger: scheme === 'dark' ? '#FB7185' : '#E11D48',
  };

  const themeVars = vars({
    '--color-canvas': hexToRgbTriplet(colors.canvas),
    '--color-surface': hexToRgbTriplet(colors.surface),
    '--color-surface-elevated': hexToRgbTriplet(colors.surfaceElevated),
    '--color-border-subtle': hexToRgbTriplet(colors.borderSubtle),
    '--color-accent': hexToRgbTriplet(colors.accent),
    '--color-accent-pressed': hexToRgbTriplet(colors.accentPressed),
    '--color-accent-fg': hexToRgbTriplet(colors.accentFg),
    '--color-on-accent': hexToRgbTriplet(colors.onAccent),
    '--color-text-primary': hexToRgbTriplet(colors.textPrimary),
    '--color-text-secondary': hexToRgbTriplet(colors.textSecondary),
    '--color-text-muted': hexToRgbTriplet(colors.textMuted),
  });

  return { colors, themeVars };
}
