import { Scale, TrendingUp } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/src/components/Card';
import { Screen } from '@/src/components/Screen';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { ACTIVITY_LABELS, GOAL_LABELS } from '@/src/features/goals/calculator';

export default function ProgressScreen() {
  const { profile } = useAuth();

  return (
    <Screen>
      <View className="mb-4">
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Progreso
        </Text>
        <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Evolución de peso y adherencia a tus metas
        </Text>
      </View>

      <Card className="mb-4 gap-3">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950">
            <TrendingUp size={20} color="#10b981" />
          </View>
          <View className="flex-1">
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              Objetivo actual
            </Text>
            <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
              {profile?.goal_type ? GOAL_LABELS[profile.goal_type] : 'Sin definir'}
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2 pt-1">
          <View className="rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
            <Text className="text-[11px] text-slate-500 dark:text-slate-400">
              Meta diaria
            </Text>
            <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {profile?.kcal_target ?? 2000} kcal
            </Text>
          </View>
          <View className="rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
            <Text className="text-[11px] text-slate-500 dark:text-slate-400">
              Actividad
            </Text>
            <Text className="text-sm font-bold text-slate-900 dark:text-slate-50">
              {profile?.activity_level
                ? ACTIVITY_LABELS[profile.activity_level].split(' ')[0]
                : 'Moderado'}
            </Text>
          </View>
        </View>
      </Card>

      <Card className="items-center py-8">
        <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 dark:bg-sky-950">
          <Scale size={24} color="#0ea5e9" />
        </View>
        <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
          Gráficos de peso y adherencia
        </Text>
        <Text className="mt-1.5 px-4 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
          Tu peso inicial ya quedó guardado en tu perfil. En el Sprint 4 verás aquí el
          registro diario de peso y las gráficas de 7 y 30 días.
        </Text>
      </Card>
    </Screen>
  );
}
