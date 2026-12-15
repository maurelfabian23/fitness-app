import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/src/features/auth/AuthProvider';
import { dietKeys } from '@/src/features/diet/hooks';
import {
  addCustomMealItem,
  addDietPlanItem,
  applyDietPlanToDay,
  createCustomMeal,
  createDietPlan,
  type CustomMealWithDetails,
  deleteCustomMeal,
  deleteCustomMealItem,
  deleteDietPlan,
  deleteDietPlanItem,
  getCustomMeal,
  getDietPlan,
  listCustomMeals,
  listDietPlans,
  logCustomMealToDay,
  updateCustomMeal,
  updateDietPlan,
} from '@/src/features/diet/plansApi';
import type { MealType } from '@/src/types/database';

export const plansKeys = {
  customMeals: (userId: string) => ['diet', 'custom-meals', userId] as const,
  customMeal: (mealId: string) => ['diet', 'custom-meal', mealId] as const,
  dietPlans: (userId: string) => ['diet', 'diet-plans', userId] as const,
  dietPlan: (planId: string) => ['diet', 'diet-plan', planId] as const,
};

// =============================================================================
// Custom Meals Hooks
// =============================================================================

export function useCustomMeals() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: plansKeys.customMeals(userId),
    queryFn: () => listCustomMeals(userId),
    enabled: Boolean(isConfigured && userId),
  });
}

export function useCustomMeal(mealId: string) {
  const { isConfigured } = useAuth();

  return useQuery({
    queryKey: plansKeys.customMeal(mealId),
    queryFn: () => getCustomMeal(mealId),
    enabled: Boolean(isConfigured && mealId),
  });
}

export function useCreateCustomMeal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { name: string; description?: string | null }) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return createCustomMeal(user.id, input);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: plansKeys.customMeals(user.id) });
    },
  });
}

export function useUpdateCustomMeal(mealId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { name?: string; description?: string | null }) =>
      updateCustomMeal(mealId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansKeys.customMeal(mealId) });
      if (user) {
        queryClient.invalidateQueries({ queryKey: plansKeys.customMeals(user.id) });
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
      }
    },
  });
}

export function useDeleteCustomMeal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mealId: string) => deleteCustomMeal(mealId),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: plansKeys.customMeals(user.id) });
      queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
    },
  });
}

export function useAddCustomMealItem(mealId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { food_id: string; quantity_g: number }) =>
      addCustomMealItem(mealId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansKeys.customMeal(mealId) });
      if (user) {
        queryClient.invalidateQueries({ queryKey: plansKeys.customMeals(user.id) });
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
      }
    },
  });
}

export function useDeleteCustomMealItem(mealId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => deleteCustomMealItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansKeys.customMeal(mealId) });
      if (user) {
        queryClient.invalidateQueries({ queryKey: plansKeys.customMeals(user.id) });
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
      }
    },
  });
}

export function useLogCustomMeal(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      mealType: MealType;
      meal: CustomMealWithDetails;
      servings: number;
    }) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return logCustomMealToDay({
        userId: user.id,
        logDate,
        ...params,
      });
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}

// =============================================================================
// Diet Plans Hooks
// =============================================================================

export function useDietPlans() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: plansKeys.dietPlans(userId),
    queryFn: () => listDietPlans(userId),
    enabled: Boolean(isConfigured && userId),
  });
}

export function useDietPlan(planId: string) {
  const { isConfigured } = useAuth();

  return useQuery({
    queryKey: plansKeys.dietPlan(planId),
    queryFn: () => getDietPlan(planId),
    enabled: Boolean(isConfigured && planId),
  });
}

export function useCreateDietPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      name: string;
      description?: string | null;
      is_active?: boolean;
    }) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return createDietPlan(user.id, input);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
    },
  });
}

export function useUpdateDietPlan(planId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      id?: string;
      name?: string;
      description?: string | null;
      is_active?: boolean;
    }) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      const targetId = params.id ?? planId;
      if (!targetId) throw new Error('Plan no especificado.');
      return updateDietPlan(user.id, targetId, {
        name: params.name,
        description: params.description,
        is_active: params.is_active,
      });
    },
    onSuccess: (_data, vars) => {
      const targetId = vars.id ?? planId;
      if (targetId) {
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlan(targetId) });
      }
      if (user) {
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
      }
    },
  });
}

export function useDeleteDietPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => deleteDietPlan(planId),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
    },
  });
}

export function useAddDietPlanItem(planId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      meal_type: MealType;
      food_id?: string | null;
      custom_meal_id?: string | null;
      quantity_g: number;
    }) => addDietPlanItem(planId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansKeys.dietPlan(planId) });
      if (user) {
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
      }
    },
  });
}

export function useDeleteDietPlanItem(planId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => deleteDietPlanItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: plansKeys.dietPlan(planId) });
      if (user) {
        queryClient.invalidateQueries({ queryKey: plansKeys.dietPlans(user.id) });
      }
    },
  });
}

export function useApplyDietPlan(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: string) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return applyDietPlanToDay({
        userId: user.id,
        logDate,
        planId,
      });
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}
