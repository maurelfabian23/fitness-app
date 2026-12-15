import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  createReminder,
  type CreateReminderInput,
  deleteReminder,
  listReminders,
  toggleReminder,
} from '@/src/features/reminders/api';
import type { Reminder } from '@/src/types/database';

export const remindersKeys = {
  all: (userId: string) => ['reminders', userId] as const,
};

export function useReminders() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? '';

  return useQuery({
    queryKey: remindersKeys.all(userId),
    queryFn: () => listReminders(userId),
    enabled: Boolean(isConfigured && userId),
  });
}

export function useCreateReminder() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateReminderInput) => {
      if (!user) throw new Error('Debes iniciar sesión.');
      return createReminder(user.id, input);
    },
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: remindersKeys.all(user.id) });
    },
  });
}

export function useToggleReminder() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { reminder: Reminder; nextEnabled: boolean }) =>
      toggleReminder(params.reminder, params.nextEnabled),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: remindersKeys.all(user.id) });
    },
  });
}

export function useDeleteReminder() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reminder: Reminder) => deleteReminder(reminder),
    onSuccess: () => {
      if (!user) return;
      queryClient.invalidateQueries({ queryKey: remindersKeys.all(user.id) });
    },
  });
}
