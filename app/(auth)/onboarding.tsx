import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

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
    <Screen keyboardAvoiding>
      <View className="mb-4">
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Configura tus metas
        </Text>
        <Text className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Calcularemos tus calorías y macros diarios recomendados. Siempre podrás ajustarlos.
        </Text>
      </View>

      <Card className="mb-4 gap-4">
        <Input
          label="Nombre"
          placeholder="¿Cómo quieres que te llamemos?"
          value={fullName}
          onChangeText={setFullName}
        />

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Sexo biológico (para fórmula basal)
          </Text>
          <View className="flex-row gap-2">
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
                  className={`flex-1 items-center rounded-xl border py-3 ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      active
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </Text>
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
            value={ageInput}
            onChangeText={setAgeInput}
          />
          <Input
            containerClassName="flex-1"
            label="Peso (kg)"
            keyboardType="decimal-pad"
            value={weightInput}
            onChangeText={setWeightInput}
          />
          <Input
            containerClassName="flex-1"
            label="Altura (cm)"
            keyboardType="numeric"
            value={heightInput}
            onChangeText={setHeightInput}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Nivel de actividad
          </Text>
          <View className="gap-2">
            {ACTIVITY_OPTIONS.map((level) => {
              const active = activityLevel === level;
              return (
                <Pressable
                  key={level}
                  onPress={() => setActivityLevel(level)}
                  className={`rounded-xl border px-3.5 py-2.5 ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <Text
                    className={`text-sm font-medium ${
                      active
                        ? 'text-emerald-800 dark:text-emerald-200'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {ACTIVITY_LABELS[level]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Objetivo principal
          </Text>
          <View className="flex-row gap-2">
            {GOAL_OPTIONS.map((goal) => {
              const active = goalType === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => setGoalType(goal)}
                  className={`flex-1 items-center rounded-xl border px-2 py-2.5 ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <Text
                    className={`text-center text-xs font-semibold ${
                      active
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {GOAL_LABELS[goal]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Card>

      <Card className="mb-4 gap-3">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-base font-bold text-slate-900 dark:text-slate-50">
              Tus metas diarias
            </Text>
            <Text className="text-xs text-slate-500 dark:text-slate-400">
              TDEE estimado: {autoTargets.tdee} kcal · Editable a mano
            </Text>
          </View>
          {Object.keys(manualOverrides).length > 0 ? (
            <Pressable onPress={() => setManualOverrides({})}>
              <Text className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Recalcular
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Calorías (kcal)"
            keyboardType="numeric"
            value={kcalValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, kcal: v }))}
          />
          <Input
            containerClassName="flex-1"
            label="Agua (ml)"
            keyboardType="numeric"
            value={waterValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, water: v }))}
          />
        </View>

        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Proteína (g)"
            keyboardType="numeric"
            value={proteinValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, protein: v }))}
          />
          <Input
            containerClassName="flex-1"
            label="Carbs (g)"
            keyboardType="numeric"
            value={carbsValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, carbs: v }))}
          />
          <Input
            containerClassName="flex-1"
            label="Grasas (g)"
            keyboardType="numeric"
            value={fatValue}
            onChangeText={(v) => setManualOverrides((prev) => ({ ...prev, fat: v }))}
          />
        </View>
      </Card>

      {errorMsg ? (
        <View className="mb-3 rounded-xl bg-rose-50 p-3 dark:bg-rose-950/50">
          <Text className="text-xs font-medium text-rose-700 dark:text-rose-300">
            {errorMsg}
          </Text>
        </View>
      ) : null}

      <Button title="Guardar y empezar" onPress={handleSave} loading={saving} />

      <Pressable onPress={signOut} className="mt-4 items-center py-2">
        <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Cerrar sesión
        </Text>
      </Pressable>
    </Screen>
  );
}
