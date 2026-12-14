import type { ActivityLevel, GoalType, Sex } from '@/src/types/database';

export interface NutritionCalculatorInput {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
}

export interface NutritionTargets {
  bmr: number;
  tdee: number;
  kcalTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
}

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentario (poco o nada de ejercicio)',
  light: 'Ligero (1-3 días/semana)',
  moderate: 'Moderado (3-5 días/semana)',
  active: 'Activo (6-7 días/semana)',
  very_active: 'Muy activo (entrenamiento intenso/doble)',
};

export const GOAL_LABELS: Record<GoalType, string> = {
  lose: 'Perder grasa',
  maintain: 'Mantener peso',
  gain: 'Ganar músculo',
};

const GOAL_KCAL_ADJUSTMENTS: Record<GoalType, number> = {
  lose: -400,
  maintain: 0,
  gain: 300,
};

/**
 * Computes daily calorie, macronutrient, and hydration targets using the
 * Mifflin-St Jeor equation and evidence-based macro splits.
 */
export function calculateNutritionTargets(
  input: NutritionCalculatorInput
): NutritionTargets {
  const { sex, age, weightKg, heightCm, activityLevel, goalType } = input;

  const sexOffset = sex === 'male' ? 5 : -161;
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);

  const rawKcalTarget = tdee + GOAL_KCAL_ADJUSTMENTS[goalType];
  const kcalTarget =
    goalType === 'lose' ? Math.max(1200, rawKcalTarget) : Math.max(1200, rawKcalTarget);

  const proteinFactor = goalType === 'maintain' ? 1.8 : 2.0;
  const proteinTargetG = Math.round(weightKg * proteinFactor);
  const fatTargetG = Math.round((kcalTarget * 0.25) / 9);

  const remainingKcal = kcalTarget - proteinTargetG * 4 - fatTargetG * 9;
  const carbsTargetG = Math.max(0, Math.round(remainingKcal / 4));

  const rawWaterMl = weightKg * 35;
  const clampedWaterMl = Math.min(4500, Math.max(1800, rawWaterMl));
  const waterTargetMl = Math.round(clampedWaterMl / 50) * 50;

  return {
    bmr,
    tdee,
    kcalTarget,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    waterTargetMl,
  };
}
