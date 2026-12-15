import {
  scaleExistingLogItem,
  scaleFoodMacros,
  shiftISODate,
} from '@/src/features/diet/nutrition';
import { supabase } from '@/src/lib/supabase';
import type { DailyLog, DailyLogItem, Food, MealType } from '@/src/types/database';

export interface DailyLogWithItems {
  log: DailyLog | null;
  items: DailyLogItem[];
}

export interface CreateFoodInput {
  name: string;
  brand?: string | null;
  serving_size_g: number;
  serving_label?: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface LoggableFood {
  id?: string | null;
  name: string;
  serving_size_g: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export async function getDailyLogWithItems(
  userId: string,
  logDate: string
): Promise<DailyLogWithItems> {
  const { data: logData, error: logError } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', logDate)
    .maybeSingle();

  if (logError) throw logError;

  const log = (logData as DailyLog | null) ?? null;
  if (!log) {
    return { log: null, items: [] };
  }

  const { data: itemsData, error: itemsError } = await supabase
    .from('daily_log_items')
    .select('*')
    .eq('daily_log_id', log.id)
    .order('logged_at', { ascending: true });

  if (itemsError) throw itemsError;

  return {
    log,
    items: (itemsData as DailyLogItem[]) ?? [],
  };
}

export async function ensureDailyLog(
  userId: string,
  logDate: string
): Promise<DailyLog> {
  const { data, error } = await supabase
    .from('daily_logs')
    .upsert(
      { user_id: userId, log_date: logDate },
      { onConflict: 'user_id,log_date' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as DailyLog;
}

export async function updateDailyWater(
  userId: string,
  logDate: string,
  deltaMl: number
): Promise<DailyLog> {
  const log = await ensureDailyLog(userId, logDate);
  const nextWater = Math.max(0, Math.min(15000, (log.water_ml ?? 0) + deltaMl));

  const { data, error } = await supabase
    .from('daily_logs')
    .update({ water_ml: nextWater })
    .eq('id', log.id)
    .select('*')
    .single();

  if (error) throw error;
  return data as DailyLog;
}

export async function listAccessibleFoods(search?: string): Promise<Food[]> {
  let query = supabase
    .from('foods')
    .select('*')
    .order('user_id', { ascending: false, nullsFirst: false })
    .order('name', { ascending: true })
    .limit(100);

  const trimmed = search?.trim();
  if (trimmed) {
    query = query.ilike('name', `%${trimmed}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as Food[]) ?? [];
}

export async function createUserFood(
  userId: string,
  input: CreateFoodInput
): Promise<Food> {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Ingresa el nombre del alimento.');
  }
  if (!Number.isFinite(input.serving_size_g) || input.serving_size_g <= 0) {
    throw new Error('La porción base debe ser mayor a 0 g.');
  }
  if (!Number.isFinite(input.kcal) || input.kcal < 0) {
    throw new Error('Las calorías deben ser un número mayor o igual a 0.');
  }

  const servingG = Math.min(5000, Math.round(input.serving_size_g * 10) / 10);
  const servingLabel =
    input.serving_label?.trim() || `${Math.round(servingG)}g`;

  const { data, error } = await supabase
    .from('foods')
    .insert({
      user_id: userId,
      source: 'user',
      name: name.slice(0, 120),
      brand: input.brand?.trim().slice(0, 80) || null,
      serving_size_g: servingG,
      serving_label: servingLabel.slice(0, 40),
      kcal: Math.min(10000, Math.max(0, input.kcal)),
      protein_g: Math.min(1000, Math.max(0, input.protein_g || 0)),
      carbs_g: Math.min(1000, Math.max(0, input.carbs_g || 0)),
      fat_g: Math.min(1000, Math.max(0, input.fat_g || 0)),
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as Food;
}

export async function deleteUserFood(foodId: string): Promise<void> {
  const { error } = await supabase.from('foods').delete().eq('id', foodId);
  if (error) throw error;
}

export async function logFoodToDay(params: {
  userId: string;
  logDate: string;
  mealType: MealType;
  food: LoggableFood;
  quantityG: number;
}): Promise<DailyLogItem> {
  const { userId, logDate, mealType, food, quantityG } = params;
  if (!Number.isFinite(quantityG) || quantityG <= 0 || quantityG > 10000) {
    throw new Error('Ingresa una cantidad válida en gramos (mayor a 0).');
  }

  const dailyLog = await ensureDailyLog(userId, logDate);
  const scaled = scaleFoodMacros(food, quantityG);

  const { data, error } = await supabase
    .from('daily_log_items')
    .insert({
      daily_log_id: dailyLog.id,
      meal_type: mealType,
      food_id: food.id ?? null,
      name_snapshot: food.name.trim().slice(0, 120),
      quantity_g: Math.round(quantityG * 10) / 10,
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

export async function updateDailyLogItemQuantity(
  item: DailyLogItem,
  newQuantityG: number
): Promise<DailyLogItem> {
  if (!Number.isFinite(newQuantityG) || newQuantityG <= 0 || newQuantityG > 10000) {
    throw new Error('Ingresa una cantidad válida en gramos (mayor a 0).');
  }

  const scaled = scaleExistingLogItem(item, newQuantityG);
  const { data, error } = await supabase
    .from('daily_log_items')
    .update({
      quantity_g: Math.round(newQuantityG * 10) / 10,
      kcal: scaled.kcal,
      protein_g: scaled.protein_g,
      carbs_g: scaled.carbs_g,
      fat_g: scaled.fat_g,
    })
    .eq('id', item.id)
    .select('*')
    .single();

  if (error) throw error;
  return data as DailyLogItem;
}

export async function toggleDailyLogItemCompleted(
  itemId: string,
  isCompleted: boolean
): Promise<DailyLogItem> {
  const { data, error } = await supabase
    .from('daily_log_items')
    .update({ is_completed: isCompleted })
    .eq('id', itemId)
    .select('*')
    .single();

  if (error) throw error;
  return data as DailyLogItem;
}

export async function deleteDailyLogItem(itemId: string): Promise<void> {
  const { error } = await supabase.from('daily_log_items').delete().eq('id', itemId);
  if (error) throw error;
}

export async function copyYesterdayLog(
  userId: string,
  targetDate: string
): Promise<number> {
  const yesterday = shiftISODate(targetDate, -1);
  const { items: yesterdayItems } = await getDailyLogWithItems(userId, yesterday);

  if (yesterdayItems.length === 0) {
    throw new Error('No hay comidas registradas el día anterior para copiar.');
  }

  const targetLog = await ensureDailyLog(userId, targetDate);

  const rowsToInsert = yesterdayItems.map((item) => ({
    daily_log_id: targetLog.id,
    meal_type: item.meal_type,
    food_id: item.food_id,
    name_snapshot: item.name_snapshot,
    quantity_g: item.quantity_g,
    kcal: item.kcal,
    protein_g: item.protein_g,
    carbs_g: item.carbs_g,
    fat_g: item.fat_g,
    is_completed: true,
  }));

  const { error } = await supabase.from('daily_log_items').insert(rowsToInsert);
  if (error) throw error;

  return rowsToInsert.length;
}
