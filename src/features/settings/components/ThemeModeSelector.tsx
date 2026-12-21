import { Moon, Smartphone, Sun } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { ScalePressable } from '@/src/components/Motion';
import type { ThemeMode } from '@/src/features/settings/types';
import { hapticSelection } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';

const OPTIONS: {
  mode: ThemeMode;
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}[] = [
  {
    mode: 'system',
    label: 'Sistema',
    renderIcon: (color) => <Smartphone size={16} color={color} />,
  },
  {
    mode: 'dark',
    label: 'Oscuro',
    renderIcon: (color) => <Moon size={16} color={color} />,
  },
  {
    mode: 'light',
    label: 'Claro',
    renderIcon: (color) => <Sun size={16} color={color} />,
  },
];

export function ThemeModeSelector() {
  const { themeMode, setThemeMode, colors } = useAppTheme();

  return (
    <View className="gap-2.5">
      <AppText weight="semibold" className="text-xs text-text-secondary">
        Tema de la interfaz
      </AppText>
      <View className="flex-row rounded-2xl border border-border-subtle bg-surface-elevated p-1">
        {OPTIONS.map((opt) => {
          const active = themeMode === opt.mode;
          const iconColor = active ? colors.onAccent : colors.textSecondary;

          return (
            <ScalePressable
              key={opt.mode}
              containerClassName="flex-1"
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              haptic="none"
              onPress={() => {
                if (active) return;
                hapticSelection();
                setThemeMode(opt.mode);
              }}
              className={`flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 ${
                active ? 'bg-lime-accent' : ''
              }`}
            >
              {opt.renderIcon(iconColor)}
              <AppText
                weight={active ? 'bold' : 'medium'}
                className={`text-xs ${
                  active ? 'text-on-accent' : 'text-text-secondary'
                }`}
              >
                {opt.label}
              </AppText>
            </ScalePressable>
          );
        })}
      </View>
    </View>
  );
}
