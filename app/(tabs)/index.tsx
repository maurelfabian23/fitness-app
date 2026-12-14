import { Droplets, Flame, Plus } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/src/components/Card';
import { ProgressBar } from '@/src/components/ProgressBar';
import { Screen } from '@/src/components/Screen';
import { SectionHeader } from '@/src/components/SectionHeader';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from '@/src/features/diet/types';

function formatTodaySpanish(date: Date): string {
  const days = [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
  ];
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  return `${days[date.getDay()]}, ${date.getDate()} de ${months[date.getMonth()]}`;
}

export default function TodayScreen() {
  const { profile } = useAuth();

  const kcalTarget = profile?.kcal_target ?? 2000;
  const proteinTarget = profile?.protein_target_g ?? 150;
  const carbsTarget = profile?.carbs_target_g ?? 200;
  const fatTarget = profile?.fat_target_g ?? 65;
  const waterTarget = profile?.water_target_ml ?? 2500;

  return (
    <Screen>
      <View className="mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {formatTodaySpanish(new Date())}
          </Text>
          <Text className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-slate-50">
            Hola{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </Text>
        </View>
      </View>

      <Card className="mb-4 gap-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-950">
              <Flame size={20} color="#10b981" />
            </View>
            <View>
              <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Resumen calórico
              </Text>
              <Text className="text-xs text-slate-500 dark:text-slate-400">
                Meta diaria configurada
              </Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-xl font-bold text-slate-900 dark:text-slate-50">
              0 <Text className="text-xs font-normal text-slate-500">/ {kcalTarget} kcal</Text>
            </Text>
            <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {kcalTarget} kcal disponibles
            </Text>
          </View>
        </View>

        <ProgressBar
          label="Calorías"
          current={0}
          target={kcalTarget}
          unit="kcal"
          barColorClassName="bg-emerald-500"
        />

        <View className="gap-2.5 pt-1">
          <ProgressBar
            label="Proteína"
            current={0}
            target={proteinTarget}
            barColorClassName="bg-sky-500"
          />
          <ProgressBar
            label="Carbohidratos"
            current={0}
            target={carbsTarget}
            barColorClassName="bg-amber-500"
          />
          <ProgressBar
            label="Grasas"
            current={0}
            target={fatTarget}
            barColorClassName="bg-rose-500"
          />
        </View>
      </Card>

      <Card className="mb-5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky-100 dark:bg-sky-950">
            <Droplets size={20} color="#0ea5e9" />
          </View>
          <View>
            <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Hidratación
            </Text>
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              0 / {waterTarget} ml hoy
            </Text>
          </View>
        </View>
        <View className="rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
          <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Sprint 2
          </Text>
        </View>
      </Card>

      <SectionHeader
        title="Comidas del día"
        subtitle="El registro de alimentos estará disponible en el Sprint 2"
      />

      <View className="gap-3">
        {MEAL_TYPE_ORDER.map((mealType) => (
          <Card key={mealType} className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {MEAL_TYPE_LABELS[mealType]}
              </Text>
              <View className="flex-row items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                <Plus size={14} color="#64748b" />
                <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  0 kcal
                </Text>
              </View>
            </View>
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              Sin alimentos registrados aún.
            </Text>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
