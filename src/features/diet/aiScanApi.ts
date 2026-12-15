import { FunctionsHttpError } from '@supabase/supabase-js';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import {
  type AiScannedFoodItem,
  type AiScanResult,
  sanitizeAiScanResult,
  type ScanDestinationMode,
} from '@/src/features/diet/aiScan';
import { createUserFood, ensureDailyLog } from '@/src/features/diet/api';
import {
  addCustomMealItem,
  addDietPlanItem,
  createCustomMeal,
  createDietPlan,
} from '@/src/features/diet/plansApi';
import { supabase } from '@/src/lib/supabase';
import type { MealType } from '@/src/types/database';

export interface PreparedScanImage {
  imageBase64: string;
  mimeType: 'image/jpeg';
}

export interface SaveScannedMealInput {
  mode: ScanDestinationMode;
  mealName: string;
  mealDescription?: string | null;
  items: AiScannedFoodItem[];
  logDate: string;
  mealType: MealType;
  isCompleted: boolean;
  alsoSaveCustomMeal?: boolean;
  dietPlanId?: string | null;
  newPlanName?: string | null;
}

export interface SaveScannedMealResult {
  loggedItemsCount: number;
  customMealId: string | null;
  dietPlanId: string | null;
  createdFoodsCount: number;
}

export async function prepareImageForScan(
  uri: string
): Promise<PreparedScanImage> {
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: 1024,
    maxHeight: 1024,
  });
  const imageRef = await context.renderAsync();
  const saved = await imageRef.saveAsync({
    compress: 0.72,
    format: SaveFormat.JPEG,
    base64: true,
  });

  if (!saved.base64) {
    throw new Error('No pudimos preparar la imagen para enviarla.');
  }

  return {
    imageBase64: saved.base64,
    mimeType: 'image/jpeg',
  };
}

async function extractFunctionErrorMessage(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const payload = (await error.context.json()) as { error?: unknown };
      if (typeof payload?.error === 'string' && payload.error.trim()) {
        return payload.error.trim();
      }
    } catch {
      // Fallback to generic message below
    }
  }

  if (error instanceof Error && error.message.trim()) {
    if (error.message.includes('Failed to send a request')) {
      return 'No pudimos conectar con el servidor de IA. Revisa tu conexión.';
    }
    return error.message;
  }

  return 'No pudimos analizar la foto en este momento.';
}

export async function analyzeFoodPhoto(input: {
  imageUri: string;
  userContext?: string;
}): Promise<AiScanResult> {
  const { imageBase64, mimeType } = await prepareImageForScan(input.imageUri);
  const userContext = input.userContext?.trim().slice(0, 240) || undefined;

  const { data, error } = await supabase.functions.invoke('scan-food-photo', {
    body: {
      imageBase64,
      mimeType,
      userContext,
    },
  });

  if (error) {
    throw new Error(await extractFunctionErrorMessage(error));
  }

  return sanitizeAiScanResult(data);
}

async function createCustomMealWithScannedItems(
  userId: string,
  mealName: string,
  mealDescription: string | null | undefined,
  items: AiScannedFoodItem[]
): Promise<{ customMealId: string; foodIds: string[] }> {
  const createdFoods = await Promise.all(
    items.map((item) => {
      const safeGrams = Math.max(1, Math.round(item.estimated_grams * 10) / 10);
      return createUserFood(userId, {
        name: item.name,
        serving_size_g: safeGrams,
        serving_label: `${Math.round(safeGrams)}g`,
        kcal: item.kcal,
        protein_g: item.protein_g,
        carbs_g: item.carbs_g,
        fat_g: item.fat_g,
      });
    })
  );

  const customMeal = await createCustomMeal(userId, {
    name: mealName,
    description: mealDescription ?? null,
  });

  await Promise.all(
    createdFoods.map((food, index) =>
      addCustomMealItem(customMeal.id, {
        food_id: food.id,
        quantity_g: Math.max(
          1,
          Math.round(items[index].estimated_grams * 10) / 10
        ),
      })
    )
  );

  return {
    customMealId: customMeal.id,
    foodIds: createdFoods.map((f) => f.id),
  };
}

export async function saveScannedMeal(
  userId: string,
  input: SaveScannedMealInput
): Promise<SaveScannedMealResult> {
  const mealName = input.mealName.trim().slice(0, 120);
  if (!mealName) {
    throw new Error('Ingresa un nombre para la comida.');
  }
  if (input.items.length === 0) {
    throw new Error('Agrega al menos un alimento antes de guardar.');
  }

  const shouldCreateCustomMeal =
    input.mode === 'meal' ||
    input.mode === 'plan' ||
    (input.mode === 'daily' && Boolean(input.alsoSaveCustomMeal));

  let customMealId: string | null = null;
  let foodIds: (string | null)[] = input.items.map(() => null);
  let createdFoodsCount = 0;

  if (shouldCreateCustomMeal) {
    const created = await createCustomMealWithScannedItems(
      userId,
      mealName,
      input.mealDescription,
      input.items
    );
    customMealId = created.customMealId;
    foodIds = created.foodIds;
    createdFoodsCount = created.foodIds.length;
  }

  let targetPlanId: string | null = null;
  if (input.mode === 'plan' && customMealId) {
    const newPlanName = input.newPlanName?.trim();
    if (newPlanName) {
      const createdPlan = await createDietPlan(userId, {
        name: newPlanName,
        description: null,
        is_active: false,
      });
      targetPlanId = createdPlan.id;
    } else if (input.dietPlanId) {
      targetPlanId = input.dietPlanId;
    } else {
      throw new Error('Selecciona un plan de dieta o crea uno nuevo.');
    }

    await addDietPlanItem(targetPlanId, {
      meal_type: input.mealType,
      custom_meal_id: customMealId,
      quantity_g: 1,
    });
  }

  let loggedItemsCount = 0;
  if (input.mode === 'daily') {
    const dailyLog = await ensureDailyLog(userId, input.logDate);
    const rows = input.items.map((item, idx) => ({
      daily_log_id: dailyLog.id,
      meal_type: input.mealType,
      food_id: foodIds[idx] ?? null,
      name_snapshot: item.name.trim().slice(0, 120),
      quantity_g: Math.max(1, Math.round(item.estimated_grams * 10) / 10),
      kcal: Math.max(0, Math.round(item.kcal * 10) / 10),
      protein_g: Math.max(0, Math.round(item.protein_g * 10) / 10),
      carbs_g: Math.max(0, Math.round(item.carbs_g * 10) / 10),
      fat_g: Math.max(0, Math.round(item.fat_g * 10) / 10),
      is_completed: input.isCompleted,
    }));

    const { error } = await supabase.from('daily_log_items').insert(rows);
    if (error) throw error;
    loggedItemsCount = rows.length;
  }

  return {
    loggedItemsCount,
    customMealId,
    dietPlanId: targetPlanId,
    createdFoodsCount,
  };
}
