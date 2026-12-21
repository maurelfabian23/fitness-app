import type { UiPreferences } from '@/src/features/settings/types';

export type Sex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type ReminderType = 'meal' | 'water' | 'weight' | 'workout';

export type FoodSource = 'user' | 'seed' | 'open_food_facts';

export interface Profile {
  id: string;
  full_name: string | null;
  sex: Sex | null;
  birth_date: string | null;
  height_cm: number | null;
  activity_level: ActivityLevel | null;
  goal_type: GoalType | null;
  kcal_target: number | null;
  protein_target_g: number | null;
  carbs_target_g: number | null;
  fat_target_g: number | null;
  water_target_ml: number;
  onboarding_completed: boolean;
  ui_preferences?: Partial<UiPreferences> | null;
  created_at: string;
  updated_at: string;
}

export interface Food {
  id: string;
  user_id: string | null;
  source: FoodSource;
  external_id: string | null;
  name: string;
  brand: string | null;
  serving_size_g: number;
  serving_label: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  created_at: string;
  updated_at: string;
}

export interface CustomMeal {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomMealItem {
  id: string;
  custom_meal_id: string;
  food_id: string;
  quantity_g: number;
}

export interface DietPlan {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DietPlanItem {
  id: string;
  diet_plan_id: string;
  meal_type: MealType;
  food_id: string | null;
  custom_meal_id: string | null;
  quantity_g: number;
}

export interface DailyLog {
  id: string;
  user_id: string;
  log_date: string;
  water_ml: number;
  applied_plan_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyLogItem {
  id: string;
  daily_log_id: string;
  meal_type: MealType;
  food_id: string | null;
  name_snapshot: string;
  quantity_g: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  is_completed: boolean;
  logged_at: string;
}

export interface WeightLog {
  id: string;
  user_id: string;
  log_date: string;
  weight_kg: number;
  notes: string | null;
  created_at: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  type: ReminderType;
  title: string;
  time_local: string;
  days_of_week: number[];
  is_enabled: boolean;
  local_notification_ids: string[];
  created_at: string;
  updated_at: string;
}
