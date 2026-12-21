export type ThemeMode = 'system' | 'dark' | 'light';
export type ResolvedScheme = 'dark' | 'light';

export type AccentPresetId =
  | 'lime'
  | 'blue'
  | 'emerald'
  | 'coral'
  | 'violet'
  | 'amber'
  | 'cyan'
  | 'rose'
  | 'custom';

export type CardSpan = 'full' | 'half';
export type DashboardScreenKey = 'today' | 'progress';
export type LayoutPresetId = 'standard' | 'compact' | 'minimal';

export interface DashboardCardConfig {
  id: string;
  visible: boolean;
  span: CardSpan;
}

export type DashboardLayouts = Record<DashboardScreenKey, DashboardCardConfig[]>;

export interface UiPreferences {
  themeMode: ThemeMode;
  accentPreset: AccentPresetId;
  customAccentHex: string | null;
  layouts: DashboardLayouts;
}
