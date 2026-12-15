import { ensureDailyLog } from '@/src/features/diet/api';
import { scaleFoodMacros } from '@/src/features/diet/nutrition';
import {
  computeCustomMealTotals,
  computeDietPlanTotals,
  type CustomMealTotals,
  type DietPlanTotals,
  scaleCustomMealTotals,
} from '@/src/features/diet/plansMath';
import { supabase } from '@/src/lib/supabase';
import type {
  CustomMeal,
  CustomMealItem,
  DailyLogItem,
  DietPlan,
  DietPlanItem,
  Food,
  MealType,
} from '@/src/types/database';

export interface CustomMealItemWithFood extends CustomMealItem {
  food: Food | null;
}

export interface CustomMealWithDetails extends CustomMeal {
  items: CustomMealItemWithFood[];
  totals: CustomMealTotals;
}

export interface DietPlanItemWithDetails extends DietPlanItem {
  food: Food | null;
  custom_meal: CustomMealWithDetails | null;
}

export interface DietPlanWithDetails extends DietPlan {
  items: DietPlanItemWithDetails[];
  totals: DietPlanTotals;
}

interface RawCustomMealRow extends CustomMeal {
  custom_meal_items?: (CustomMealItem & { food?: Food | null })[];
}

interface RawDietPlanItemRow extends DietPlanItem {
  food?: Food | null;
  custom_meal?: RawCustomMealRow | null;
}

interface RawDietPlanRow extends DietPlan {
  diet_plan_items?: RawDietPlanItemRow[];
}

function hydrateCustomMeal(raw: RawCustomMealRow): CustomMealWithDetails {
  const items: CustomMealItemWithFood[] = (raw.custom_meal_items ?? []).map((it) => ({
    id: it.id,
    custom_meal_id: it.custom_meal_id,
    food_id: it.food_id,
    quantity_g: Number(it.quantity_g) || 0,
    food: it.food ?? null,
  }));

  return {
    id: raw.id,
    user_id: raw.user_id,
    name: raw.name,
    description: raw.description,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    items,
    totals: computeCustomMealTotals(items),
  };
}

function hydrateDietPlan(raw: RawDietPlanRow): DietPlanWithDetails {
  const items: DietPlanItemWithDetails[] = (raw.diet_plan_items ?? []).map((it) => {
    const customMeal = it.custom_meal ? hydrateCustomMeal(it.custom_meal) : null;
    return {
      id: it.id,
      diet_plan_id: it.diet_plan_id,
      meal_type: it.meal_type,
      food_id: it.food_id,
      custom_meal_id: it.custom_meal_id,
      quantity_g: Number(it.quantity_g) || 0,
      food: it.food ?? null,
      custom_meal: customMeal,
    };
  });

  const totals = computeDietPlanTotals(
    items.map((it) => ({
      meal_type: it.meal_type,
      quantity_g: it.quantity_g,
      food: it.food,
      customMealTotals: it.custom_meal?.totals ?? null,
    }))
  );

  return {
    id: raw.id,
    user_id: raw.user_id,
    name: raw.name,
    description: raw.description,
    is_active: raw.is_active,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    items,
    totals,
  };
}

// =============================================================================
// Custom Meals (Platos Frecuentes)
// =============================================================================

const CUSTOM_MEAL_SELECT = `
  *,
  custom_meal_items (
    *,
    food:foods (*)
  )
`;

export async function listCustomMeals(
  userId: string
): Promise<CustomMealWithDetails[]> {
  const { data, error } = await supabase
    .from('custom_meals')
    .select(CUSTOM_MEAL_SELECT)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return ((data as RawCustomMealRow[]) ?? []).map(hydrateCustomMeal);
}

export async function getCustomMeal(
  mealId: string
): Promise<CustomMealWithDetails | null> {
  const { data, error } = await supabase
    .from('custom_meals')
    .select(CUSTOM_MEAL_SELECT)
    .eq('id', mealId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return hydrateCustomMeal(data as RawCustomMealRow);
}

export async function createCustomMeal(
  userId: string,
  input: { name: string; description?: string | null }
): Promise<CustomMeal> {
  const name = input.name.trim();
  if (!name) throw new Error('Ingresa un nombre para el plato frecuente.');

  const { data, error } = await supabase
    .from('custom_meals')
    .insert({
      user_id: userId,
      name: name.slice(0, 120),
      description: input.description?.trim().slice(0, 240) || null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as CustomMeal;
}

export async function updateCustomMeal(
  mealId: string,
  input: { name?: string; description?: string | null }
): Promise<CustomMeal> {
  const patch: Record<string, string | null> = {};
  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed) throw new Error('El nombre no puede estar vacío.');
    patch.name = trimmed.slice(0, 120);
  }
  if (input.description !== undefined) {
    patch.description = input.description?.trim().slice(0, 240) || null;
  }

  const { data, error } = await supabase
    .from('custom_meals')
    .update(patch)
    .eq('id', mealId)
    .select('*')
    .single();

  if (error) throw error;
  return data as CustomMeal;
}

export async function deleteCustomMeal(mealId: string): Promise<void> {
  const { error } = await supabase.from('custom_meals').delete().eq('id', mealId);
  if (error) throw error;
}

export async function addCustomMealItem(
  customMealId: string,
  input: { food_id: string; quantity_g: number }
): Promise<CustomMealItem> {
  if (!Number.isFinite(input.quantity_g) || input.quantity_g <= 0 || input.quantity_g > 10000) {
    throw new Error('Ingresa una cantidad válida en gramos (mayor a 0).');
  }

  const { data, error } = await supabase
    .from('custom_meal_items')
    .insert({
      custom_meal_id: customMealId,
      food_id: input.food_id,
      quantity_g: Math.round(input.quantity_g * 10) / 10,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as CustomMealItem;
}

export async function deleteCustomMealItem(itemId: string): Promise<void> {
  const { error } = await supabase.from('custom_meal_items').delete().eq('id', itemId);
  if (error) throw error;
}

export async function logCustomMealToDay(params: {
  userId: string;
  logDate: string;
  mealType: MealType;
  meal: CustomMealWithDetails;
  servings: number;
}): Promise<DailyLogItem> {
  const { userId, logDate, mealType, meal, servings } = params;
  if (!Number.isFinite(servings) || servings <= 0 || servings > 20) {
    throw new Error('Ingresa una cantidad de porciones válida (mayor a 0).');
  }
  if (meal.items.length === 0) {
    throw new Error('Este plato aún no tiene ingredientes cargados.');
  }

  const dailyLog = await ensureDailyLog(userId, logDate);
  const scaled = scaleCustomMealTotals(meal.totals, servings);
  const label =
    servings === 1 ? meal.name : `${meal.name} (${servings}x)`;

  const { data, error } = await supabase
    .from('daily_log_items')
    .insert({
      daily_log_id: dailyLog.id,
      meal_type: mealType,
      food_id: null,
      name_snapshot: label.slice(0, 120),
      quantity_g: Math.max(1, scaled.total_g),
      kcal: scaled.kcal,
      protein_g: scaled.protein_g,
      carbs_g: scaled.carbs_g,
      fat_g: scaled.fat_g,
      is_completed: true,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as DailyLogItem;
}

// =============================================================================
// Diet Plans (Planes de Dieta)
// =============================================================================

const DIET_PLAN_SELECT = `
  *,
  diet_plan_items (
    *,
    food:foods (*),
    custom_meal:custom_meals (
      *,
      custom_meal_items (
        *,
        food:foods (*)
      )
    )
  )
`;

export async function listDietPlans(userId: string): Promise<DietPlanWithDetails[]> {
  const { data, error } = await supabase
    .from('diet_plans')
    .select(DIET_PLAN_SELECT)
    .eq('user_id', userId)
    .order('is_active', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return ((data as RawDietPlanRow[]) ?? []).map(hydrateDietPlan);
}

export async function getDietPlan(planId: string): Promise<DietPlanWithDetails | null> {
  const { data, error } = await supabase
    .from('diet_plans')
    .select(DIET_PLAN_SELECT)
    .eq('id', planId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return hydrateDietPlan(data as RawDietPlanRow);
}

export async function createDietPlan(
  userId: string,
  input: { name: string; description?: string | null; is_active?: boolean }
): Promise<DietPlan> {
  const name = input.name.trim();
  if (!name) throw new Error('Ingresa un nombre para el plan de dieta.');

  if (input.is_active) {
    const { error: resetError } = await supabase
      .from('diet_plans')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('is_active', true);
    if (resetError) throw resetError;
  }

  const { data, error } = await supabase
    .from('diet_plans')
    .insert({
      user_id: userId,
      name: name.slice(0, 120),
      description: input.description?.trim().slice(0, 240) || null,
      is_active: Boolean(input.is_active),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as DietPlan;
}

export async function updateDietPlan(
  userId: string,
  planId: string,
  input: { name?: string; description?: string | null; is_active?: boolean }
): Promise<DietPlan> {
  if (input.is_active) {
    const { error: resetError } = await supabase
      .from('diet_plans')
      .update({ is_active: false })
      .eq('user_id', userId)
      .neq('id', planId)
      .eq('is_active', true);
    if (resetError) throw resetError;
  }

  const patch: Record<string, string | boolean | null> = {};
  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed) throw new Error('El nombre del plan no puede estar vacío.');
    patch.name = trimmed.slice(0, 120);
  }
  if (input.description !== undefined) {
    patch.description = input.description?.trim().slice(0, 240) || null;
  }
  if (input.is_active !== undefined) {
    patch.is_active = input.is_active;
  }

  const { data, error } = await supabase
    .from('diet_plans')
    .update(patch)
    .eq('id', planId)
    .select('*')
    .single();

  if (error) throw error;
  return data as DietPlan;
}

export async function deleteDietPlan(planId: string): Promise<void> {
  const { error } = await supabase.from('diet_plans').delete().eq('id', planId);
  if (error) throw error;
}

export async function addDietPlanItem(
  dietPlanId: string,
  input: {
    meal_type: MealType;
    food_id?: string | null;
    custom_meal_id?: string | null;
    quantity_g: number;
  }
): Promise<DietPlanItem> {
  const hasFood = Boolean(input.food_id);
  const hasMeal = Boolean(input.custom_meal_id);
  if (hasFood === hasMeal) {
    throw new Error('Selecciona un alimento o un plato frecuente.');
  }
  if (!Number.isFinite(input.quantity_g) || input.quantity_g <= 0 || input.quantity_g > 10000) {
    throw new Error('Ingresa una cantidad válida mayor a 0.');
  }

  const { data, error } = await supabase
    .from('diet_plan_items')
    .insert({
      diet_plan_id: dietPlanId,
      meal_type: input.meal_type,
      food_id: input.food_id ?? null,
      custom_meal_id: input.custom_meal_id ?? null,
      quantity_g: Math.round(input.quantity_g * 10) / 10,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as DietPlanItem;
}

export async function deleteDietPlanItem(itemId: string): Promise<void> {
  const { error } = await supabase.from('diet_plan_items').delete().eq('id', itemId);
  if (error) throw error;
}

/**
 * Applies a diet plan to the selected date by creating unchecked daily_log_items
 * so the user can check them off as completed throughout the day.
 */
export async function applyDietPlanToDay(params: {
  userId: string;
  logDate: string;
  planId: string;
}): Promise<number> {
  const { userId, logDate, planId } = params;
  const plan = await getDietPlan(planId);
  if (!plan) {
    throw new Error('No encontramos el plan de dieta seleccionado.');
  }
  if (plan.items.length === 0) {
    throw new Error('Este plan todavía no tiene alimentos ni platos agregados.');
  }

  const dailyLog = await ensureDailyLog(userId, logDate);

  const rowsToInsert = plan.items
    .map((item) => {
      if (item.food) {
        const scaled = scaleFoodMacros(item.food, item.quantity_g);
        return {
          daily_log_id: dailyLog.id,
          meal_type: item.meal_type,
          food_id: item.food.id,
          name_snapshot: item.food.name.slice(0, 120),
          quantity_g: item.quantity_g,
          kcal: scaled.kcal,
          protein_g: scaled.protein_g,
          carbs_g: scaled.carbs_g,
          fat_g: scaled.fat_g,
          is_completed: false,
        };
      }

      if (item.custom_meal) {
        const servings = item.quantity_g;
        const scaled = scaleCustomMealTotals(item.custom_meal.totals, servings);
        const label =
          servings === 1
            ? item.custom_meal.name
            : `${item.custom_meal.name} (${servings}x)`;
        return {
          daily_log_id: dailyLog.id,
          meal_type: item.meal_type,
          food_id: null,
          name_snapshot: label.slice(0, 120),
          quantity_g: Math.max(1, scaled.total_g),
          kcal: scaled.kcal,
          protein_g: scaled.protein_g,
          carbs_g: scaled.carbs_g,
          fat_g: scaled.fat_g,
          is_completed: false,
        };
      }

      return null;
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (rowsToInsert.length === 0) {
    throw new Error('No hay elementos válidos en este plan para aplicar.');
  }

  const { error: insertError } = await supabase
    .from('daily_log_items')
    .insert(rowsToInsert);
  if (insertError) throw insertError;

  const { error: updateLogError } = await supabase
    .from('daily_logs')
    .update({ applied_plan_id: planId })
    .eq('id', dailyLog.id);
  if (updateLogError) throw updateLogError;

  return rowsToInsert.length;
}
