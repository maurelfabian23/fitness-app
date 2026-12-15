import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  copyYesterdayLog,
  type CreateFoodInput,
  createUserFood,
  deleteDailyLogItem,
  deleteUserFood,
  getDailyLogWithItems,
  listAccessibleFoods,
  logFoodToDay,
  type LoggableFood,
  toggleDailyLogItemCompleted,
  updateDailyLogItemQuantity,
  updateDailyWater,
} from '@/src/features/diet/api';
import { searchOpenFoodFacts } from '@/src/lib/openFoodFacts';
import type { DailyLogItem, MealType } from '@/src/types/database';

export const dietKeys = {
  all: ['diet'] as const,
  dailyLog: (userId: string, logDate: string) =>
    ['diet', 'daily-log', userId, logDate] as const,
  foods: (userId: string, search: string) =>
    ['diet', 'foods', userId, search] as const,
  foodsRoot: (userId: string) => ['diet', 'foods', userId] as const,
  offSearch: (query: string) => ['diet', 'off-search', query] as const,
};

export function useDailyLog(logDate: string) {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: dietKeys.dailyLog(userId, logDate),
    queryFn: () => getDailyLogWithItems(userId, logDate),
    enabled: Boolean(isConfigured && userId && logDate),
  });
}

export function useUpdateWater(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (deltaMl: number) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return updateDailyWater(user.id, logDate, deltaMl);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}

export function useFoods(search: string) {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: dietKeys.foods(userId, search.trim().toLowerCase()),
    queryFn: () => listAccessibleFoods(search),
    enabled: Boolean(isConfigured && userId),
  });
}

export function useOpenFoodFactsSearch(query: string, enabled: boolean) {
  const normalized = query.trim().toLowerCase();

  return useQuery({
    queryKey: dietKeys.offSearch(normalized),
    queryFn: () => searchOpenFoodFacts(normalized),
    enabled: enabled && normalized.length >= 2,
    staleTime: 1000 * 60 * 30,
    retry: 0,
  });
}

export function useCreateFood() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateFoodInput) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return createUserFood(user.id, input);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: dietKeys.foodsRoot(user.id) });
    },
  });
}

export function useDeleteFood() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (foodId: string) => deleteUserFood(foodId),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: dietKeys.foodsRoot(user.id) });
    },
  });
}

export function useLogFoodItem(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      mealType: MealType;
      food: LoggableFood;
      quantityG: number;
    }) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return logFoodToDay({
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

export function useUpdateLogItemQuantity(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { item: DailyLogItem; newQuantityG: number }) =>
      updateDailyLogItemQuantity(params.item, params.newQuantityG),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}

export function useToggleLogItem(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { itemId: string; isCompleted: boolean }) =>
      toggleDailyLogItemCompleted(params.itemId, params.isCompleted),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}

export function useDeleteLogItem(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => deleteDailyLogItem(itemId),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}

export function useCopyYesterday(logDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return copyYesterdayLog(user.id, logDate);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({
        queryKey: dietKeys.dailyLog(user.id, logDate),
      });
    },
  });
}
