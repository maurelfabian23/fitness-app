import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  analyzeFoodPhoto,
  saveScannedMeal,
  type SaveScannedMealInput,
} from '@/src/features/diet/aiScanApi';
import { dietKeys } from '@/src/features/diet/hooks';
import { plansKeys } from '@/src/features/diet/plansHooks';

export function useAnalyzeFoodPhoto() {
  return useMutation({
    mutationFn: (input: { imageUri: string; userContext?: string }) =>
      analyzeFoodPhoto(input),
  });
}

export function useSaveScannedMeal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveScannedMealInput) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return saveScannedMeal(user.id, input);
    },
    onSuccess: (result, variables) => {
      if (!user) return;

      if (variables.mode === 'daily') {
        queryClient.invalidateQueries({
          queryKey: dietKeys.dailyLog(user.id, variables.logDate),
        });
        queryClient.invalidateQueries({
          queryKey: ['goals', 'adherence', user.id],
        });
      }

      if (result.createdFoodsCount > 0) {
        queryClient.invalidateQueries({
          queryKey: dietKeys.foodsRoot(user.id),
        });
      }

      if (result.customMealId) {
        queryClient.invalidateQueries({
          queryKey: plansKeys.customMeals(user.id),
        });
      }

      if (result.dietPlanId) {
        queryClient.invalidateQueries({
          queryKey: plansKeys.dietPlans(user.id),
        });
        queryClient.invalidateQueries({
          queryKey: plansKeys.dietPlan(result.dietPlanId),
        });
      }
    },
  });
}
