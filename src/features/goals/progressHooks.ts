import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/src/features/auth/AuthProvider';
import { toLocalISODate } from '@/src/features/diet/nutrition';
import {
  deleteWeightLog,
  listDailyAdherenceHistory,
  listWeightLogs,
  upsertWeightLog,
} from '@/src/features/goals/progressApi';

export const progressKeys = {
  weights: (userId: string) => ['goals', 'weight-logs', userId] as const,
  adherence: (userId: string, fromDate: string) =>
    ['goals', 'adherence', userId, fromDate] as const,
};

export function useWeightLogs() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: progressKeys.weights(userId),
    queryFn: () => listWeightLogs(userId),
    enabled: Boolean(isConfigured && userId),
  });
}

export function useUpsertWeightLog() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      log_date: string;
      weight_kg: number;
      notes?: string | null;
    }) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return upsertWeightLog(user.id, input);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: progressKeys.weights(user.id) });
    },
  });
}

export function useDeleteWeightLog() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (logId: string) => deleteWeightLog(logId),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: progressKeys.weights(user.id) });
    },
  });
}

export function useAdherenceHistory() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  const now = new Date();
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const fromDateISO = toLocalISODate(threeMonthsAgo);

  return useQuery({
    queryKey: progressKeys.adherence(userId, fromDateISO),
    queryFn: () => listDailyAdherenceHistory(userId, fromDateISO),
    enabled: Boolean(isConfigured && userId),
  });
}
