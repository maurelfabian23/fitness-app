import {
  type MacroValues,
  type ScalableFood,
  scaleFoodMacros,
} from '@/src/features/diet/nutrition';
import type { MealType } from '@/src/types/database';

export interface CustomMealTotals extends MacroValues {
  total_g: number;
}

export interface DietPlanTotals extends MacroValues {
  itemCount: number;
  byMealKcal: Record<MealType, number>;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Sums scaled macros and total grams across all ingredients of a custom meal.
 */
export function computeCustomMealTotals(
  items: { quantity_g: number; food: ScalableFood | null | undefined }[]
): CustomMealTotals {
  let kcal = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;
  let total_g = 0;

  for (const item of items) {
    const qty = Number(item.quantity_g) || 0;
    if (!item.food || qty <= 0) continue;

    const scaled = scaleFoodMacros(item.food, qty);
    kcal += scaled.kcal;
    protein_g += scaled.protein_g;
    carbs_g += scaled.carbs_g;
    fat_g += scaled.fat_g;
    total_g += qty;
  }

  return {
    kcal: round1(kcal),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
    total_g: round1(total_g),
  };
}

/**
 * Scales a custom meal's totals by a serving multiplier (e.g., 1 = full meal).
 */
export function scaleCustomMealTotals(
  totals: CustomMealTotals,
  servings: number
): CustomMealTotals {
  const safeServings = Math.max(0, servings);
  return {
    kcal: round1(totals.kcal * safeServings),
    protein_g: round1(totals.protein_g * safeServings),
    carbs_g: round1(totals.carbs_g * safeServings),
    fat_g: round1(totals.fat_g * safeServings),
    total_g: round1(totals.total_g * safeServings),
  };
}

export interface PlanItemForTotals {
  meal_type: MealType;
  quantity_g: number;
  food?: ScalableFood | null;
  customMealTotals?: CustomMealTotals | null;
}

/**
 * Computes total macros and per-meal kcal for a diet plan template.
 */
export function computeDietPlanTotals(items: PlanItemForTotals[]): DietPlanTotals {
  const byMealKcal: Record<MealType, number> = {
    breakfast: 0,
    lunch: 0,
    snack: 0,
    dinner: 0,
  };

  let kcal = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;

  for (const item of items) {
    const qty = Number(item.quantity_g) || 0;
    if (qty <= 0) continue;

    let macros: MacroValues | null = null;
    if (item.food) {
      macros = scaleFoodMacros(item.food, qty);
    } else if (item.customMealTotals) {
      macros = scaleCustomMealTotals(item.customMealTotals, qty);
    }

    if (!macros) continue;

    kcal += macros.kcal;
    protein_g += macros.protein_g;
    carbs_g += macros.carbs_g;
    fat_g += macros.fat_g;
    byMealKcal[item.meal_type] = round1(byMealKcal[item.meal_type] + macros.kcal);
  }

  return {
    kcal: round1(kcal),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
    itemCount: items.length,
    byMealKcal,
  };
}
