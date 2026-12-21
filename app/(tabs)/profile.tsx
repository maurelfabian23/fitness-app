import { useRouter } from 'expo-router';
import { Bell, ChevronRight, Palette, RefreshCw, Settings } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { BentoReveal, ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import { SectionHeader } from '@/src/components/SectionHeader';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { calculateNutritionTargets, GOAL_LABELS } from '@/src/features/goals/calculator';
import { useWeightLogs } from '@/src/features/goals/progressHooks';
import { useReminders } from '@/src/features/reminders/hooks';
import { hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';

function getInitials(name?: string | null): string {
  if (!name?.trim()) return 'FA';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

interface TargetsDraft {
  kcal?: string;
  protein?: string;
  carbs?: string;
  fat?: string;
  water?: string;
}

export default function ProfileScreen() {
  const { user, profile, updateProfile, signOut } = useAuth();
  const { colors, themeMode, accentHex } = useAppTheme();
  const router = useRouter();
  const remindersQuery = useReminders();
  const weightLogsQuery = useWeightLogs();

  const activeRemindersCount = (remindersQuery.data ?? []).filter(
    (r) => r.is_enabled
  ).length;
  const latestWeightKg = weightLogsQuery.data?.[0]?.weight_kg
    ? Number(weightLogsQuery.data[0].weight_kg)
    : null;

  const [draft, setDraft] = useState<TargetsDraft>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const kcal = draft.kcal ?? String(profile?.kcal_target ?? 2000);
  const protein = draft.protein ?? String(profile?.protein_target_g ?? 150);
  const carbs = draft.carbs ?? String(profile?.carbs_target_g ?? 200);
  const fat = draft.fat ?? String(profile?.fat_target_g ?? 65);
  const water = draft.water ?? String(profile?.water_target_ml ?? 2500);

  const themeModeLabel =
    themeMode === 'system'
      ? 'Sistema'
      : themeMode === 'light'
        ? 'Claro'
        : 'Oscuro';

  const handleRecalculate = () => {
    setFeedback(null);
    setErrorMsg(null);
    const birthYear = profile?.birth_date
      ? Number(profile.birth_date.slice(0, 4))
      : new Date().getFullYear() - 28;
    const age = Math.min(100, Math.max(14, new Date().getFullYear() - birthYear));

    const baseWeightKg = latestWeightKg ?? 75;
    const recalculated = calculateNutritionTargets({
      sex: profile?.sex ?? 'male',
      age,
      weightKg: baseWeightKg,
      heightCm: Number(profile?.height_cm ?? 175),
      activityLevel: profile?.activity_level ?? 'moderate',
      goalType: profile?.goal_type ?? 'maintain',
    });

    setDraft({
      kcal: String(recalculated.kcalTarget),
      protein: String(recalculated.proteinTargetG),
      carbs: String(recalculated.carbsTargetG),
      fat: String(recalculated.fatTargetG),
      water: String(recalculated.waterTargetMl),
    });
    hapticSelection();
    setFeedback(
      latestWeightKg
        ? `Recalculado con tu último peso (${latestWeightKg.toFixed(1)} kg). Pulsa Guardar para aplicar.`
        : 'Valores recalculados (usa 75 kg base si aún no registras otro peso). Pulsa Guardar para aplicar.'
    );
  };

  const handleSaveTargets = async () => {
    setFeedback(null);
    setErrorMsg(null);
    const kcalNum = Number(kcal);
    if (!Number.isFinite(kcalNum) || kcalNum < 800) {
      setErrorMsg('Las calorías deben ser al menos 800 kcal.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        kcal_target: Math.round(kcalNum),
        protein_target_g: Math.max(0, Math.round(Number(protein) || 0)),
        carbs_target_g: Math.max(0, Math.round(Number(carbs) || 0)),
        fat_target_g: Math.max(0, Math.round(Number(fat) || 0)),
        water_target_ml: Math.max(500, Math.round(Number(water) || 2500)),
      });
      setDraft({});
      hapticSuccess();
      setFeedback('Metas actualizadas correctamente.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar metas.');
    } finally {
      setSaving(false);
    }
  };

  const goalShort = profile?.goal_type
    ? GOAL_LABELS[profile.goal_type].split(' ')[0]
    : 'Mantener';

  return (
    <Screen keyboardAvoiding>
      {/* Athlete-style Header */}
      <BentoReveal index={0}>
        <Card className="mb-6">
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-lime-accent bg-surface-elevated">
              <AppText weight="extrabold" className="text-xl text-accent-fg">
                {getInitials(profile?.full_name)}
              </AppText>
            </View>
            <View className="flex-1">
              <AppText weight="extrabold" className="text-xl text-text-primary">
                {profile?.full_name || 'Usuario'}
              </AppText>
              <AppText className="mt-0.5 text-xs text-text-secondary">
                {user?.email}
              </AppText>
            </View>
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Abrir ajustes"
              onPress={() => router.push('/settings')}
              className="h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated active:bg-border-subtle"
            >
              <Settings size={18} color={colors.textPrimary} />
            </ScalePressable>
          </View>

          <View className="mt-5 flex-row border-t border-border-subtle pt-4">
            <View className="flex-1 items-center border-r border-border-subtle">
              <AppText className="text-[11px] text-text-secondary">Objetivo</AppText>
              <AppText weight="bold" className="mt-0.5 text-sm text-text-primary">
                {goalShort}
              </AppText>
            </View>
            <View className="flex-1 items-center border-r border-border-subtle">
              <AppText className="text-[11px] text-text-secondary">Calorías</AppText>
              <AppText weight="bold" tabular className="mt-0.5 text-sm text-accent-fg">
                {profile?.kcal_target ?? 2000}
              </AppText>
            </View>
            <View className="flex-1 items-center">
              <AppText className="text-[11px] text-text-secondary">Agua</AppText>
              <AppText weight="bold" tabular className="mt-0.5 text-sm text-text-primary">
                {((profile?.water_target_ml ?? 2500) / 1000).toFixed(1)} L
              </AppText>
            </View>
          </View>
        </Card>
      </BentoReveal>

      <BentoReveal index={1}>
        <SectionHeader
          title="Metas nutricionales"
          rightSlot={
            <ScalePressable
              onPress={handleRecalculate}
              className="flex-row items-center gap-1.5 rounded-full border border-lime-accent/30 bg-lime-accent/15 px-3.5 py-1.5"
            >
              <RefreshCw size={13} color={colors.accentFg} />
              <AppText weight="bold" className="text-xs text-accent-fg">
                Recalcular
              </AppText>
            </ScalePressable>
          }
        />

        <Card className="mb-6 gap-3.5">
          <View className="flex-row gap-3">
            <Input
              containerClassName="flex-1"
              label="Calorías (kcal)"
              keyboardType="numeric"
              tabular
              value={kcal}
              onChangeText={(v) => setDraft((prev) => ({ ...prev, kcal: v }))}
            />
            <Input
              containerClassName="flex-1"
              label="Agua (ml)"
              keyboardType="numeric"
              tabular
              value={water}
              onChangeText={(v) => setDraft((prev) => ({ ...prev, water: v }))}
            />
          </View>

          <View className="flex-row gap-3">
            <Input
              containerClassName="flex-1"
              label="Proteína (g)"
              keyboardType="numeric"
              tabular
              value={protein}
              onChangeText={(v) => setDraft((prev) => ({ ...prev, protein: v }))}
            />
            <Input
              containerClassName="flex-1"
              label="Carbs (g)"
              keyboardType="numeric"
              tabular
              value={carbs}
              onChangeText={(v) => setDraft((prev) => ({ ...prev, carbs: v }))}
            />
            <Input
              containerClassName="flex-1"
              label="Grasas (g)"
              keyboardType="numeric"
              tabular
              value={fat}
              onChangeText={(v) => setDraft((prev) => ({ ...prev, fat: v }))}
            />
          </View>

          {errorMsg ? (
            <View className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
              <AppText weight="medium" className="text-xs text-rose-500 dark:text-rose-400">
                {errorMsg}
              </AppText>
            </View>
          ) : null}
          {feedback ? (
            <View className="rounded-2xl border border-lime-accent/30 bg-lime-accent/10 p-3">
              <AppText weight="medium" className="text-xs text-accent-fg">
                {feedback}
              </AppText>
            </View>
          ) : null}

          <Button title="Guardar metas" onPress={handleSaveTargets} loading={saving} />
        </Card>
      </BentoReveal>

      <BentoReveal index={2}>
        <SectionHeader title="Personalización" />
        <ScalePressable onPress={() => router.push('/settings')}>
          <Card className="mb-4 flex-row items-center gap-3.5 active:bg-surface-elevated">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-lime-accent/15">
              <Palette size={20} color={colors.accentFg} />
            </View>
            <View className="flex-1">
              <AppText weight="bold" className="text-sm text-text-primary">
                Ajustes y apariencia
              </AppText>
              <AppText className="mt-0.5 text-xs text-text-secondary">
                Tema {themeModeLabel} · Color de acento · Diseño de tarjetas
              </AppText>
            </View>
            <View className="flex-row items-center gap-2">
              <View
                className="h-4 w-4 rounded-full border border-border-subtle"
                style={{ backgroundColor: accentHex }}
              />
              <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated">
                <ChevronRight size={17} color={colors.textPrimary} />
              </View>
            </View>
          </Card>
        </ScalePressable>
      </BentoReveal>

      <BentoReveal index={3}>
        <SectionHeader title="Recordatorios" />
        <ScalePressable onPress={() => router.push('/reminders')}>
          <Card className="mb-6 flex-row items-center gap-3.5 active:bg-surface-elevated">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-amber-500/15">
              <Bell size={20} color={colors.carbs} />
            </View>
            <View className="flex-1">
              <AppText weight="bold" className="text-sm text-text-primary">
                Comidas, agua y pesaje
              </AppText>
              <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                {activeRemindersCount === 0
                  ? 'Configura alertas locales diarias'
                  : `${activeRemindersCount} ${
                      activeRemindersCount === 1
                        ? 'recordatorio activo'
                        : 'recordatorios activos'
                    }`}
              </AppText>
            </View>
            <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated">
              <ChevronRight size={17} color={colors.textPrimary} />
            </View>
          </Card>
        </ScalePressable>
      </BentoReveal>

      <BentoReveal index={4}>
        <Button title="Cerrar sesión" variant="outline" onPress={signOut} />
      </BentoReveal>
    </Screen>
  );
}
