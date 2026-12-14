import { useRouter } from 'expo-router';
import { Droplets, Flame, Plus, Trophy } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';

import { ActivityRings } from '@/src/components/ActivityRings';
import { AppText } from '@/src/components/AppText';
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

function getInitials(name?: string | null): string {
  if (!name?.trim()) return 'FA';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function TodayScreen() {
  const { profile } = useAuth();
  const router = useRouter();

  const kcalCurrent = 0;
  const proteinCurrent = 0;
  const carbsCurrent = 0;
  const fatCurrent = 0;
  const waterCurrent = 0;

  const kcalTarget = profile?.kcal_target ?? 2000;
  const proteinTarget = profile?.protein_target_g ?? 150;
  const carbsTarget = profile?.carbs_target_g ?? 200;
  const fatTarget = profile?.fat_target_g ?? 65;
  const waterTarget = profile?.water_target_ml ?? 2500;

  const firstName = profile?.full_name?.trim().split(' ')[0];
  const initials = getInitials(profile?.full_name);

  return (
    <Screen>
      {/* Header */}
      <View className="mb-6 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3.5">
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            className="h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated"
          >
            <AppText weight="bold" className="text-sm text-lime-accent">
              {initials}
            </AppText>
          </Pressable>
          <View>
            <AppText weight="bold" className="text-xl text-white">
              Hola{firstName ? `, ${firstName}` : ''}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              {formatTodaySpanish(new Date())}
            </AppText>
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/(tabs)/progress')}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <Trophy size={19} color="#D2FF57" />
        </Pressable>
      </View>

      {/* Daily Activity Card (Img 1) */}
      <Card className="mb-4">
        <View className="mb-3 flex-row items-center justify-between">
          <AppText weight="bold" className="text-base text-white">
            Actividad diaria
          </AppText>
          <Pressable onPress={() => router.push('/(tabs)/progress')}>
            <AppText weight="semibold" className="text-xs text-lime-accent">
              Ver todo
            </AppText>
          </Pressable>
        </View>

        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1 gap-3">
            <View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-lime-accent" />
                <AppText weight="medium" className="text-xs text-text-secondary">
                  Calorías
                </AppText>
              </View>
              <AppText weight="bold" tabular className="mt-0.5 text-lg text-white">
                {kcalCurrent}{' '}
                <AppText weight="regular" tabular className="text-xs text-text-secondary">
                  / {kcalTarget} kcal
                </AppText>
              </AppText>
            </View>

            <View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-sky-400" />
                <AppText weight="medium" className="text-xs text-text-secondary">
                  Proteína
                </AppText>
              </View>
              <AppText weight="bold" tabular className="mt-0.5 text-lg text-white">
                {proteinCurrent}{' '}
                <AppText weight="regular" tabular className="text-xs text-text-secondary">
                  / {proteinTarget} g
                </AppText>
              </AppText>
            </View>

            <View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-blue-400" />
                <AppText weight="medium" className="text-xs text-text-secondary">
                  Hidratación
                </AppText>
              </View>
              <AppText weight="bold" tabular className="mt-0.5 text-lg text-white">
                {(waterCurrent / 1000).toFixed(1)}{' '}
                <AppText weight="regular" tabular className="text-xs text-text-secondary">
                  / {(waterTarget / 1000).toFixed(1)} L
                </AppText>
              </AppText>
            </View>
          </View>

          <ActivityRings
            caloriesPct={(kcalCurrent / Math.max(1, kcalTarget)) * 100}
            proteinPct={(proteinCurrent / Math.max(1, proteinTarget)) * 100}
            waterPct={(waterCurrent / Math.max(1, waterTarget)) * 100}
            size={122}
          />
        </View>
      </Card>

      {/* 2-Column Bento Row (Img 2) */}
      <View className="mb-4 flex-row gap-3">
        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
              <Flame size={18} color="#D2FF57" />
            </View>
            <View className="rounded-full bg-surface-elevated px-2.5 py-1">
              <AppText weight="semibold" className="text-[10px] text-lime-accent">
                Meta
              </AppText>
            </View>
          </View>
          <View>
            <AppText weight="extrabold" tabular className="text-3xl text-white">
              {Math.max(0, kcalTarget - kcalCurrent)}
              <AppText weight="medium" className="text-sm text-text-secondary">
                {' '}
                kcal
              </AppText>
            </AppText>
            <AppText weight="semibold" className="mt-1 text-xs text-white">
              Disponibles hoy
            </AppText>
            <AppText className="mt-0.5 text-[11px] text-text-secondary">
              Objetivo diario
            </AppText>
          </View>
        </Card>

        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-blue-500/15">
              <Droplets size={18} color="#60A5FA" />
            </View>
            <View className="rounded-full bg-surface-elevated px-2.5 py-1">
              <AppText weight="semibold" className="text-[10px] text-text-secondary">
                Sprint 2
              </AppText>
            </View>
          </View>
          <View>
            <AppText weight="extrabold" tabular className="text-3xl text-white">
              {waterCurrent}
              <AppText weight="medium" className="text-sm text-text-secondary">
                {' '}
                ml
              </AppText>
            </AppText>
            <AppText weight="semibold" className="mt-1 text-xs text-white">
              Hidratación
            </AppText>
            <AppText tabular className="mt-0.5 text-[11px] text-text-secondary">
              Meta {waterTarget} ml
            </AppText>
          </View>
        </Card>
      </View>

      {/* Macros Card */}
      <Card className="mb-6 gap-3.5">
        <View className="flex-row items-center justify-between">
          <AppText weight="bold" className="text-base text-white">
            Macronutrientes
          </AppText>
          <AppText tabular className="text-xs text-text-secondary">
            0% completado
          </AppText>
        </View>
        <ProgressBar
          label="Proteína"
          current={proteinCurrent}
          target={proteinTarget}
          barColor="#38BDF8"
        />
        <ProgressBar
          label="Carbohidratos"
          current={carbsCurrent}
          target={carbsTarget}
          barColor="#FBBF24"
        />
        <ProgressBar
          label="Grasas"
          current={fatCurrent}
          target={fatTarget}
          barColor="#FB7185"
        />
      </Card>

      {/* Meals Section */}
      <SectionHeader
        title="Comidas del día"
        subtitle="Registro de alimentos disponible en el Sprint 2"
      />

      <View className="gap-3">
        {MEAL_TYPE_ORDER.map((mealType) => (
          <Card key={mealType} className="gap-2">
            <View className="flex-row items-center justify-between">
              <View>
                <AppText weight="bold" className="text-base text-white">
                  {MEAL_TYPE_LABELS[mealType]}
                </AppText>
                <AppText className="mt-0.5 text-xs text-text-secondary">
                  Sin alimentos registrados aún
                </AppText>
              </View>

              <View className="flex-row items-center gap-2.5">
                <View className="rounded-full bg-surface-elevated px-3 py-1">
                  <AppText weight="semibold" tabular className="text-xs text-text-secondary">
                    0 kcal
                  </AppText>
                </View>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
                  <Plus size={17} color="#D2FF57" />
                </View>
              </View>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
