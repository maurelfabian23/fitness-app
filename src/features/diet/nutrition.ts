import type { DailyLogItem, MealType } from '@/src/types/database';

export interface MacroValues {
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface ScalableFood extends MacroValues {
  serving_size_g: number;
}

export interface MealSummary {
  items: DailyLogItem[];
  kcal: number;
}

export interface DailySummary extends MacroValues {
  byMeal: Record<MealType, MealSummary>;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalISODate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shiftISODate(isoDate: string, deltaDays: number): string {
  const date = parseLocalISODate(isoDate);
  date.setDate(date.getDate() + deltaDays);
  return toLocalISODate(date);
}

/**
 * Scales a food's base serving macros to the target quantity in grams.
 */
export function scaleFoodMacros(food: ScalableFood, quantityG: number): MacroValues {
  const base = food.serving_size_g > 0 ? food.serving_size_g : 100;
  const safeQty = Math.max(0, quantityG);
  const ratio = safeQty / base;

  return {
    kcal: round1(food.kcal * ratio),
    protein_g: round1(food.protein_g * ratio),
    carbs_g: round1(food.carbs_g * ratio),
    fat_g: round1(food.fat_g * ratio),
  };
}

/**
 * Proportionally recalculates macros when editing the quantity of an existing log item.
 */
export function scaleExistingLogItem(
  item: MacroValues & { quantity_g: number },
  newQuantityG: number
): MacroValues {
  const prevQty = item.quantity_g > 0 ? item.quantity_g : 100;
  const ratio = Math.max(0, newQuantityG) / prevQty;

  return {
    kcal: round1(item.kcal * ratio),
    protein_g: round1(item.protein_g * ratio),
    carbs_g: round1(item.carbs_g * ratio),
    fat_g: round1(item.fat_g * ratio),
  };
}

/**
 * Aggregates completed daily log items into totals and meal-grouped lists.
 */
export function summarizeDailyItems(items: DailyLogItem[]): DailySummary {
  const byMeal: Record<MealType, MealSummary> = {
    breakfast: { items: [], kcal: 0 },
    lunch: { items: [], kcal: 0 },
    snack: { items: [], kcal: 0 },
    dinner: { items: [], kcal: 0 },
  };

  let kcal = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;

  for (const item of items) {
    byMeal[item.meal_type].items.push(item);
    if (item.is_completed) {
      const itemKcal = Number(item.kcal) || 0;
      const itemProtein = Number(item.protein_g) || 0;
      const itemCarbs = Number(item.carbs_g) || 0;
      const itemFat = Number(item.fat_g) || 0;

      byMeal[item.meal_type].kcal = round1(byMeal[item.meal_type].kcal + itemKcal);
      kcal += itemKcal;
      protein_g += itemProtein;
      carbs_g += itemCarbs;
      fat_g += itemFat;
    }
  }

  return {
    kcal: round1(kcal),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
    byMeal,
  };
}
