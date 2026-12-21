import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useColorScheme as useSystemColorScheme, View } from 'react-native';

import {
  DEFAULT_LAYOUTS,
  LAYOUT_PRESETS,
  normalizeLayout,
} from '@/src/features/settings/bentoLayout';
import type {
  AccentPresetId,
  DashboardCardConfig,
  DashboardLayouts,
  DashboardScreenKey,
  LayoutPresetId,
  ResolvedScheme,
  ThemeMode,
  UiPreferences,
} from '@/src/features/settings/types';
import { normalizeHex } from '@/src/theme/colorMath';
import {
  ACCENT_PRESETS,
  resolveThemeColors,
  type ThemeColors,
} from '@/src/theme/presets';

export type { ThemeMode, ResolvedScheme };

const STORAGE_KEY = '@fitness_app/ui_preferences_v1';

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
  themeMode: 'dark',
  accentPreset: 'lime',
  customAccentHex: null,
  layouts: DEFAULT_LAYOUTS,
};

const VALID_ACCENT_IDS = new Set<string>([
  ...ACCENT_PRESETS.map((p) => p.id),
  'custom',
]);

export function sanitizeUiPreferences(raw: unknown): UiPreferences {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_UI_PREFERENCES;
  }

  const candidate = raw as Partial<UiPreferences>;

  const themeMode: ThemeMode =
    candidate.themeMode === 'system' ||
    candidate.themeMode === 'dark' ||
    candidate.themeMode === 'light'
      ? candidate.themeMode
      : 'dark';

  const customAccentHex =
    typeof candidate.customAccentHex === 'string'
      ? normalizeHex(candidate.customAccentHex)
      : null;

  let accentPreset: AccentPresetId =
    typeof candidate.accentPreset === 'string' &&
    VALID_ACCENT_IDS.has(candidate.accentPreset)
      ? (candidate.accentPreset as AccentPresetId)
      : 'lime';

  if (accentPreset === 'custom' && !customAccentHex) {
    accentPreset = 'lime';
  }

  const rawLayouts =
    candidate.layouts && typeof candidate.layouts === 'object'
      ? candidate.layouts
      : undefined;

  const layouts: DashboardLayouts = {
    today: normalizeLayout('today', rawLayouts?.today),
    progress: normalizeLayout('progress', rawLayouts?.progress),
  };

  return {
    themeMode,
    accentPreset,
    customAccentHex,
    layouts,
  };
}

function hasStoredPreferences(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  return Object.keys(raw as Record<string, unknown>).length > 0;
}

interface ThemeContextValue {
  preferences: UiPreferences;
  themeMode: ThemeMode;
  resolvedScheme: ResolvedScheme;
  isDark: boolean;
  accentPreset: AccentPresetId;
  customAccentHex: string | null;
  accentHex: string;
  colors: ThemeColors;
  themeVars: ReturnType<typeof resolveThemeColors>['themeVars'];
  layouts: DashboardLayouts;
  hydrated: boolean;
  revision: number;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setAccentPreset: (preset: AccentPresetId) => Promise<void>;
  setCustomAccentHex: (hex: string) => Promise<boolean>;
  updateLayout: (
    screen: DashboardScreenKey,
    nextCards: DashboardCardConfig[]
  ) => Promise<void>;
  applyLayoutPreset: (
    screen: DashboardScreenKey,
    presetId: LayoutPresetId
  ) => Promise<void>;
  resetLayout: (screen: DashboardScreenKey) => Promise<void>;
  resetAllPreferences: () => Promise<void>;
  hydrateFromRemote: (remote: unknown) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const { setColorScheme } = useNativeWindColorScheme();

  const [preferences, setPreferences] = useState<UiPreferences>(
    DEFAULT_UI_PREFERENCES
  );
  const [hydrated, setHydrated] = useState(false);
  const [revision, setRevision] = useState(0);
  const preferencesRef = useRef(preferences);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        try {
          const parsed = JSON.parse(raw);
          setPreferences(sanitizeUiPreferences(parsed));
        } catch {
          // Ignore malformed local cache
        }
      })
      .finally(() => {
        if (mounted) setHydrated(true);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const resolvedScheme: ResolvedScheme = useMemo(() => {
    if (preferences.themeMode === 'system') {
      return systemScheme === 'light' ? 'light' : 'dark';
    }
    return preferences.themeMode;
  }, [preferences.themeMode, systemScheme]);

  const isDark = resolvedScheme === 'dark';

  useEffect(() => {
    setColorScheme(resolvedScheme);
  }, [resolvedScheme, setColorScheme]);

  const { colors, themeVars } = useMemo(
    () =>
      resolveThemeColors(
        resolvedScheme,
        preferences.accentPreset,
        preferences.customAccentHex
      ),
    [resolvedScheme, preferences.accentPreset, preferences.customAccentHex]
  );

  const persistLocal = useCallback(
    async (next: UiPreferences, bumpRevision = true) => {
      preferencesRef.current = next;
      setPreferences(next);
      if (bumpRevision) {
        setRevision((prev) => prev + 1);
      }
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore AsyncStorage write failures
      }
    },
    []
  );

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      await persistLocal({ ...preferencesRef.current, themeMode: mode });
    },
    [persistLocal]
  );

  const setAccentPreset = useCallback(
    async (preset: AccentPresetId) => {
      const current = preferencesRef.current;
      if (preset === 'custom' && !current.customAccentHex) {
        await persistLocal({
          ...current,
          accentPreset: 'custom',
          customAccentHex: colors.accent,
        });
        return;
      }
      await persistLocal({ ...current, accentPreset: preset });
    },
    [colors.accent, persistLocal]
  );

  const setCustomAccentHex = useCallback(
    async (hex: string): Promise<boolean> => {
      const normalized = normalizeHex(hex);
      if (!normalized) return false;
      await persistLocal({
        ...preferencesRef.current,
        accentPreset: 'custom',
        customAccentHex: normalized,
      });
      return true;
    },
    [persistLocal]
  );

  const updateLayout = useCallback(
    async (screen: DashboardScreenKey, nextCards: DashboardCardConfig[]) => {
      const normalized = normalizeLayout(screen, nextCards);
      const current = preferencesRef.current;
      await persistLocal({
        ...current,
        layouts: {
          ...current.layouts,
          [screen]: normalized,
        },
      });
    },
    [persistLocal]
  );

  const applyLayoutPreset = useCallback(
    async (screen: DashboardScreenKey, presetId: LayoutPresetId) => {
      const presetCards = LAYOUT_PRESETS[presetId].layouts[screen];
      await updateLayout(screen, presetCards);
    },
    [updateLayout]
  );

  const resetLayout = useCallback(
    async (screen: DashboardScreenKey) => {
      await updateLayout(screen, DEFAULT_LAYOUTS[screen]);
    },
    [updateLayout]
  );

  const resetAllPreferences = useCallback(async () => {
    await persistLocal(DEFAULT_UI_PREFERENCES);
  }, [persistLocal]);

  const hydrateFromRemote = useCallback(
    async (remote: unknown) => {
      if (!hasStoredPreferences(remote)) return;
      const sanitized = sanitizeUiPreferences(remote);
      const currentSerialized = JSON.stringify(preferencesRef.current);
      const remoteSerialized = JSON.stringify(sanitized);
      if (currentSerialized === remoteSerialized) return;
      await persistLocal(sanitized, false);
    },
    [persistLocal]
  );

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      preferences,
      themeMode: preferences.themeMode,
      resolvedScheme,
      isDark,
      accentPreset: preferences.accentPreset,
      customAccentHex: preferences.customAccentHex,
      accentHex: colors.accent,
      colors,
      themeVars,
      layouts: preferences.layouts,
      hydrated,
      revision,
      setThemeMode,
      setAccentPreset,
      setCustomAccentHex,
      updateLayout,
      applyLayoutPreset,
      resetLayout,
      resetAllPreferences,
      hydrateFromRemote,
    }),
    [
      preferences,
      resolvedScheme,
      isDark,
      colors,
      themeVars,
      hydrated,
      revision,
      setThemeMode,
      setAccentPreset,
      setCustomAccentHex,
      updateLayout,
      applyLayoutPreset,
      resetLayout,
      resetAllPreferences,
      hydrateFromRemote,
    ]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <View className="flex-1 bg-obsidian" style={themeVars}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside ThemeProvider');
  }
  return ctx;
}
