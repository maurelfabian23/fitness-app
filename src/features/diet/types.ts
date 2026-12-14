import type { MealType } from '@/src/types/database';

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Desayuno',
  lunch: 'Almuerzo',
  snack: 'Merienda / Snacks',
  dinner: 'Cena',
};

export const MEAL_TYPE_ORDER: MealType[] = [
  'breakfast',
  'lunch',
  'snack',
  'dinner',
];
