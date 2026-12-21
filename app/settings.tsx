import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Target,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { BentoReveal, ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import { SectionHeader } from '@/src/components/SectionHeader';
import { AccentColorPicker } from '@/src/features/settings/components/AccentColorPicker';
import { BentoLayoutEditor } from '@/src/features/settings/components/BentoLayoutEditor';
import { ThemeModeSelector } from '@/src/features/settings/components/ThemeModeSelector';
import type { DashboardScreenKey } from '@/src/features/settings/types';
import { hapticLight, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export default function SettingsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { colors, resetAllPreferences } = useAppTheme();
  const [resetNotice, setResetNotice] = useState(false);

  const initialScreen: DashboardScreenKey =
    params.tab === 'progress' ? 'progress' : 'today';

  const handleResetAll = async () => {
    await resetAllPreferences();
    hapticSuccess();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  return (
    <Screen contentClassName="pb-12">
      {/* Header */}
      <BentoReveal index={0}>
        <View className="mb-6 flex-row items-center gap-3">
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            haptic="light"
            onPress={() => {
              hapticLight();
              router.back();
            }}
            className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-surface-elevated"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </ScalePressable>
          <View className="flex-1">
            <AppText weight="extrabold" className="text-2xl text-text-primary">
              Ajustes
            </AppText>
            <AppText className="text-xs text-text-secondary">
              Apariencia, colores y organización de tarjetas
            </AppText>
          </View>
        </View>
      </BentoReveal>

      {/* Section 1: Appearance */}
      <BentoReveal index={1}>
        <SectionHeader
          title="Apariencia"
          subtitle="Modo claro/oscuro y color de acento"
        />
        <Card className="mb-6 gap-5">
          <ThemeModeSelector />
          <View className="h-[1px] bg-border-subtle" />
          <AccentColorPicker />
        </Card>
      </BentoReveal>

      {/* Section 2: Bento Grid */}
      <BentoReveal index={2}>
        <SectionHeader
          title="Diseño de tarjetas"
          subtitle="Personaliza qué ves y cómo se ordenan"
        />
        <Card className="mb-6">
          <BentoLayoutEditor initialScreen={initialScreen} />
        </Card>
      </BentoReveal>

      {/* Section 3: General Preferences */}
      <BentoReveal index={3}>
        <SectionHeader title="Preferencias generales" />
        <View className="mb-6 gap-3">
          <ScalePressable onPress={() => router.push('/reminders')}>
            <Card className="flex-row items-center gap-3.5 py-4 active:bg-surface-elevated">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-amber-500/15">
                <Bell size={18} color={colors.carbs} />
              </View>
              <View className="flex-1">
                <AppText weight="bold" className="text-sm text-text-primary">
                  Recordatorios
                </AppText>
                <AppText className="text-xs text-text-secondary">
                  Alertas diarias de comidas, agua y peso
                </AppText>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Card>
          </ScalePressable>

          <ScalePressable onPress={() => router.push('/(tabs)/profile')}>
            <Card className="flex-row items-center gap-3.5 py-4 active:bg-surface-elevated">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-lime-accent/15">
                <Target size={18} color={colors.accentFg} />
              </View>
              <View className="flex-1">
                <AppText weight="bold" className="text-sm text-text-primary">
                  Metas nutricionales
                </AppText>
                <AppText className="text-xs text-text-secondary">
                  Ajustar calorías, macros e hidratación
                </AppText>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Card>
          </ScalePressable>
        </View>

        {resetNotice ? (
          <View className="mb-3 flex-row items-center gap-2 rounded-2xl border border-lime-accent/30 bg-lime-accent/10 px-4 py-3">
            <RotateCcw size={15} color={colors.accentFg} />
            <AppText weight="medium" className="text-xs text-accent-fg">
              Todos los ajustes volvieron a sus valores por defecto.
            </AppText>
          </View>
        ) : null}

        <Button
          title="Restablecer todos los ajustes"
          variant="danger"
          onPress={handleResetAll}
        />

        <AppText className="mt-4 text-center text-[11px] text-text-muted">
          Los cambios se guardan al instante y se sincronizan con tu cuenta.
        </AppText>
      </BentoReveal>
    </Screen>
  );
}
