import { useColorScheme } from 'nativewind';
import React, { createContext, useCallback, useContext, useEffect } from 'react';

export type ThemeMode = 'dark';
export type ResolvedScheme = 'dark';

interface ThemeContextValue {
  themeMode: ThemeMode;
  resolvedScheme: ResolvedScheme;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    setColorScheme('dark');
  }, [setColorScheme]);

  const setThemeMode = useCallback(async (_mode: ThemeMode) => {
    setColorScheme('dark');
  }, [setColorScheme]);

  return (
    <ThemeContext.Provider
      value={{ themeMode: 'dark', resolvedScheme: 'dark', setThemeMode }}
    >
      {children}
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
