import { Award, Flame, Scale, TrendingUp } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Card } from '@/src/components/Card';
import { DotCalendar } from '@/src/components/DotCalendar';
import { Screen } from '@/src/components/Screen';
import { WeeklyBars } from '@/src/components/WeeklyBars';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { ACTIVITY_LABELS, GOAL_LABELS } from '@/src/features/goals/calculator';

export default function ProgressScreen() {
  const { profile } = useAuth();

  return (
    <Screen>
      <View className="mb-5">
        <AppText weight="extrabold" className="text-3xl text-white">
          Progreso
        </AppText>
        <AppText className="mt-1 text-sm text-text-secondary">
          Evolución de peso y adherencia a tus metas
        </AppText>
      </View>

      {/* 2-Column Bento Row (Img 2) */}
      <View className="mb-4 flex-row gap-3">
        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
              <TrendingUp size={18} color="#D2FF57" />
            </View>
            <View className="rounded-full bg-surface-elevated px-2.5 py-1">
              <AppText weight="semibold" className="text-[10px] text-text-secondary">
                {profile?.activity_level
                  ? ACTIVITY_LABELS[profile.activity_level].split(' ')[0]
                  : 'Moderado'}
              </AppText>
            </View>
          </View>
          <View>
            <AppText weight="bold" className="text-lg text-white">
              {profile?.goal_type ? GOAL_LABELS[profile.goal_type] : 'Mantener peso'}
            </AppText>
            <AppText className="mt-1 text-xs text-text-secondary">
              Objetivo actual
            </AppText>
          </View>
        </Card>

        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated">
              <Flame size={18} color="#D2FF57" />
            </View>
            <View className="rounded-full bg-lime-accent/15 px-2.5 py-1">
              <AppText weight="semibold" className="text-[10px] text-lime-accent">
                Diario
              </AppText>
            </View>
          </View>
          <View>
            <AppText weight="extrabold" tabular className="text-3xl text-white">
              {profile?.kcal_target ?? 2000}
              <AppText weight="medium" className="text-sm text-text-secondary">
                {' '}
                kcal
              </AppText>
            </AppText>
            <AppText className="mt-1 text-xs text-text-secondary">
              Meta diaria
            </AppText>
          </View>
        </Card>
      </View>

      {/* Dot-matrix Consistency Calendar (Img 2) */}
      <Card className="mb-4 gap-4">
        <View className="flex-row items-center justify-between">
          <View>
            <AppText weight="bold" className="text-base text-white">
              Constancia mensual
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Días registrados en los últimos 3 meses
            </AppText>
          </View>
          <View className="rounded-full bg-surface-elevated px-3 py-1">
            <AppText weight="semibold" className="text-[11px] text-lime-accent">
              Vista previa
            </AppText>
          </View>
        </View>
        <DotCalendar />
      </Card>

      {/* Weekly Bars Card (Img 3) */}
      <Card className="mb-4 gap-4">
        <View className="flex-row items-center justify-between">
          <View>
            <AppText weight="bold" className="text-base text-white">
              Resumen semanal
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Adherencia calórica · Lun a Dom
            </AppText>
          </View>
          <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated">
            <Scale size={18} color="#38BDF8" />
          </View>
        </View>

        <WeeklyBars />

        <View className="mt-1 flex-row items-center gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-3.5">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-amber-500/15">
            <Award size={20} color="#FBBF24" />
          </View>
          <View className="flex-1">
            <AppText weight="bold" className="text-sm text-white">
              ¡Vas por buen camino!
            </AppText>
            <AppText className="mt-0.5 text-xs leading-4 text-text-secondary">
              El registro diario de peso y las gráficas reales de 7 y 30 días llegarán en el Sprint 4.
            </AppText>
          </View>
        </View>
      </Card>
    </Screen>
  );
}
