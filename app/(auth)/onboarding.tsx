import { Check } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { Screen } from '@/src/components/Screen';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  ACTIVITY_LABELS,
  calculateNutritionTargets,
  GOAL_LABELS,
} from '@/src/features/goals/calculator';
import { supabase } from '@/src/lib/supabase';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { ActivityLevel, GoalType, Sex } from '@/src/types/database';

const ACTIVITY_OPTIONS: ActivityLevel[] = [
  'sedentary',
  'light',
  'moderate',
  'active',
  'very_active',
];

const GOAL_OPTIONS: GoalType[] = ['lose', 'maintain', 'gain'];

function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function OnboardingScreen() {
  const { colors } = useAppTheme();
  const { user, profile, updateProfile, signOut } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [sex, setSex] = useState<Sex>(profile?.sex ?? 'male');
  const [ageInput, setAgeInput] = useState('28');
  const [weightInput, setWeightInput] = useState('75');
  const [heightInput, setHeightInput] = useState(
    profile?.height_cm ? String(profile.height_cm) : '175'
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activity_level ?? 'moderate'
  );
  const [goalType, setGoalType] = useState<GoalType>(profile?.goal_type ?? 'maintain');

  const parsedAge = Number(ageInput) || 28;
  const parsedWeight = Number(weightInput) || 75;
  const parsedHeight = Number(heightInput) || 175;

  const autoTargets = useMemo(
    () =>
      calculateNutritionTargets({
        sex,
        age: Math.min(100, Math.max(14, parsedAge)),
        weightKg: Math.min(300, Math.max(30, parsedWeight)),
        heightCm: Math.min(250, Math.max(120, parsedHeight)),
        activityLevel,
        goalType,
      }),
    [sex, parsedAge, parsedWeight, parsedHeight, activityLevel, goalType]
  );

  const [manualOverrides, setManualOverrides] = useState<{
    kcal?: string;
    protein?: string;
    carbs?: string;
    fat?: string;
    water?: string;
  }>({});

  const kcalValue = manualOverrides.kcal ?? String(autoTargets.kcalTarget);
  const proteinValue = manualOverrides.protein ?? String(autoTargets.proteinTargetG);
  const carbsValue = manualOverrides.carbs ?? String(autoTargets.carbsTargetG);
  const fatValue = manualOverrides.fat ?? String(autoTargets.fatTargetG);
  const waterValue = manualOverrides.water ?? String(autoTargets.waterTargetMl);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!fullName.trim()) {
      setErrorMsg('Ingresa tu nombre.');
      return;
    }

    const age = Number(ageInput);
    const weightKg = Number(weightInput);
    const heightCm = Number(heightInput);
    const kcalTarget = Number(kcalValue);
    const proteinTargetG = Number(proteinValue);
    const carbsTargetG = Number(carbsValue);
    const fatTargetG = Number(fatValue);
    const waterTargetMl = Number(waterValue);

    if (!Number.isFinite(age) || age < 14 || age > 100) {
      setErrorMsg('Ingresa una edad válida (14 a 100 años).');
      return;
    }
    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 300) {
      setErrorMsg('Ingresa un peso válido en kg.');
      return;
    }
    if (!Number.isFinite(heightCm) || heightCm < 120 || heightCm > 250) {
      setErrorMsg('Ingresa una altura válida en cm.');
      return;
    }
    if (!Number.isFinite(kcalTarget) || kcalTarget < 800) {
      setErrorMsg('Ingresa una meta calórica válida (mínimo 800 kcal).');
      return;
    }

    setSaving(true);
    try {
      const approxBirthYear = new Date().getFullYear() - Math.round(age);
      const birthDate = `${approxBirthYear}-01-01`;

      await updateProfile({
        full_name: fullName.trim(),
        sex,
        birth_date: birthDate,
        height_cm: heightCm,
        activity_level: activityLevel,
        goal_type: goalType,
        kcal_target: Math.round(kcalTarget),
        protein_target_g: Math.max(0, Math.round(proteinTargetG || 0)),
        carbs_target_g: Math.max(0, Math.round(carbsTargetG || 0)),
        fat_target_g: Math.max(0, Math.round(fatTargetG || 0)),
        water_target_ml: Math.max(500, Math.round(waterTargetMl || 2500)),
        onboarding_completed: true,
      });

      if (user) {
        const { error: weightError } = await supabase.from('weight_logs').upsert(
          {
            user_id: user.id,
            log_date: toLocalISODate(new Date()),
            weight_kg: weightKg,
            notes: 'Peso inicial',
          },
          { onConflict: 'user_id,log_date' }
        );
        if (weightError) {
          throw weightError;
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar tu configuración inicial.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen keyboardAvoiding animateEntrance contentClassName="pb-10">
      <View className="mb-5">
        <View className="mb-2 self-start rounded-full bg-lime-accent/15 px-3 py-1">
          <AppText weight="bold" className="text-[11px] text-accent-fg">
            PASO INICIAL
          </AppText>
        </View>
        <AppText weight="extrabold" className="text-3xl text-text-primary">
          Configura tus metas
        </AppText>
        <AppText className="mt-1 text-sm text-text-secondary">
          Calcularemos tus calorías y macros diarios recomendados. Siempre podrás ajustarlos.
        </AppText>
      </View>

      <Card className="mb-4 gap-4">
        <Input
          label="Nombre"
          placeholder="¿Cómo quieres que te llamemos?"
          value={fullName}
          onChangeText={setFullName}
        />

        <View className="gap-2">
          <AppText weight="medium" className="text-xs text-text-secondary">
            Sexo biológico (para fórmula basal)
          </AppText>
          <View className="flex-row gap-2.5">
            {(
              [
                { value: 'male', label: 'Masculino' },
                { value: 'female', label: 'Femenino' },
              ] as const
            ).map((opt) => {
              const active = sex === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setSex(opt.value)}
                  className={`flex-1 items-center rounded-full border py-3 ${
                    active
                      ? 'border-lime-accent bg-lime-accent'
                      : 'border-border-subtle bg-surface-elevated'
                  }`}
                >
                  <AppText
                    weight="bold"
                    className={`text-sm ${active ? 'text-on-accent' : 'text-text-primary'}`}
                  >
                    {opt.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Edad"
            keyboardType="numeric"
            tabular
            value={ageInput}
            onChangeText={setAgeInput}
          />
          <Input
            containerClassName="flex-1"
            label="Peso (kg)"
            keyboardType="decimal-pad"
            tabular
            value={weightInput}
            onChangeText={setWeightInput}
          />
          <Input
            containerClassName="flex-1"
            label="Altura (cm)"
            keyboardType="numeric"
            tabular
            value={heightInput}
            onChangeText={setHeightInput}
          />
        </View>

        <View className="gap-2">
          <AppText weight="medium" className="text-xs text-text-secondary">
            Nivel de actividad
          </AppText>
          <View className="gap-2">
            {ACTIVITY_OPTIONS.map((level) => {
              const active = activityLevel === level;
              return (
                <Pressable
                  key={level}
                  onPress={() => setActivityLevel(level)}
                  className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                    active
                      ? 'border-lime-accent bg-lime-accent/15'
                      : 'border-border-subtle bg-surface-elevated'
                  }`}
                >
                  <AppText
                    weight={active ? 'bold' : 'medium'}
                    className={`flex-1 pr-2 text-sm ${
                      active ? 'text-accent-fg' : 'text-text-primary'
                    }`}
                  >
                    {ACTIVITY_LABELS[level]}
                  </AppText>
                  {active ? (
                    <View className="h-5 w-5 items-center justify-center rounded-full bg-lime-accent">
                      <Check size={12} color={colors.onAccent} strokeWidth={3} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-2">
          <AppText weight="medium" className="text-xs text-text-secondary">
            Objetivo principal
          </AppText>
          <View className="flex-row gap-2">
            {GOAL_OPTIONS.map((goal) => {
              const active = goalType === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => setGoalType(goal)}
                  className={`flex-1 items-center justify-center rounded-2xl border px-2 py-3 ${
                    active
                      ? 'border-lime-accent bg-lime-accent'
                      : 'border-border-subtle bg-surface-elevated'
                  }`}
                >
                  <AppText
                    weight="bold"
                    className={`text-center text-xs ${
                      active ? 'text-on-accent' : 'text-text-primary'
                    }`}
                  >
                    {GOAL_LABELS[goal]}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Card>

      <Card className="mb-5 gap-3.5">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            <AppText weight="bold" className="text-base text-text-primary">
              Tus metas diarias
            </AppText>
            <AppText tabular className="mt-0.5 text-xs text-text-secondary">
              TDEE estimado: {autoTargets.tdee} kcal · Editable a mano
            </AppText>
          </View>
          {Object.keys(manualOverrides).length > 0 ? (
            <Pressable
              onPress={() => setManualOverrides({})}
              className="rounded-full bg-lime-accent/15 px-3 py-1"
            >
              <AppText weight="bold" className="text-xs text-accent-fg">
                Recalcular
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Calorías (kcal)"
            keyboardType="numeric"
            tabular
            value={kcalValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, kcal: v }))}
          />
          <Input
            containerClassName="flex-1"
            label="Agua (ml)"
            keyboardType="numeric"
            tabular
            value={waterValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, water: v }))}
          />
        </View>

        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Proteína (g)"
            keyboardType="numeric"
            tabular
            value={proteinValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, protein: v }))}
          />
          <Input
            containerClassName="flex-1"
            label="Carbs (g)"
            keyboardType="numeric"
            tabular
            value={carbsValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, carbs: v }))}
          />
          <Input
            containerClassName="flex-1"
            label="Grasas (g)"
            keyboardType="numeric"
            tabular
            value={fatValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, fat: v }))}
          />
        </View>
      </Card>

      {errorMsg ? (
        <View className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
          <AppText weight="medium" className="text-xs text-rose-400">
            {errorMsg}
          </AppText>
        </View>
      ) : null}

      <Button title="Guardar y empezar" onPress={handleSave} loading={saving} />

      <Pressable onPress={signOut} className="mt-4 items-center py-2">
        <AppText weight="medium" className="text-xs text-text-secondary">
          Cerrar sesión
        </AppText>
      </Pressable>
    </Screen>
  );
}
