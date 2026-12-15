import {
  cancelScheduledNotifications,
  scheduleReminderNotifications,
} from '@/src/lib/notifications';
import { supabase } from '@/src/lib/supabase';
import type { Reminder, ReminderType } from '@/src/types/database';

const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export interface CreateReminderInput {
  type: ReminderType;
  title: string;
  time_local: string;
  days_of_week: number[];
}

function normalizeDays(days: number[]): number[] {
  const unique = Array.from(
    new Set(days.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))
  ).sort((a, b) => a - b);
  return unique;
}

export async function listReminders(userId: string): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('user_id', userId)
    .order('time_local', { ascending: true });

  if (error) throw error;
  return (data as Reminder[]) ?? [];
}

export async function createReminder(
  userId: string,
  input: CreateReminderInput
): Promise<Reminder> {
  const title = input.title.trim();
  const timeLocal = input.time_local.trim();
  const days = normalizeDays(input.days_of_week);

  if (!title) {
    throw new Error('Ingresa un título para el recordatorio.');
  }
  if (!TIME_PATTERN.test(timeLocal)) {
    throw new Error('Ingresa una hora válida en formato HH:mm (ej. 08:30).');
  }
  if (days.length === 0) {
    throw new Error('Selecciona al menos un día de la semana.');
  }

  const notificationIds = await scheduleReminderNotifications({
    title: title.slice(0, 100),
    time_local: timeLocal,
    days_of_week: days,
  });

  const { data, error } = await supabase
    .from('reminders')
    .insert({
      user_id: userId,
      type: input.type,
      title: title.slice(0, 100),
      time_local: timeLocal,
      days_of_week: days,
      is_enabled: true,
      local_notification_ids: notificationIds,
    })
    .select('*')
    .single();

  if (error) {
    await cancelScheduledNotifications(notificationIds);
    throw error;
  }

  return data as Reminder;
}

export async function toggleReminder(
  reminder: Reminder,
  nextEnabled: boolean
): Promise<Reminder> {
  let nextIds: string[] = [];

  if (nextEnabled) {
    await cancelScheduledNotifications(reminder.local_notification_ids ?? []);
    nextIds = await scheduleReminderNotifications({
      title: reminder.title,
      time_local: reminder.time_local,
      days_of_week: reminder.days_of_week ?? [1, 2, 3, 4, 5, 6, 7],
    });
  } else {
    await cancelScheduledNotifications(reminder.local_notification_ids ?? []);
    nextIds = [];
  }

  const { data, error } = await supabase
    .from('reminders')
    .update({
      is_enabled: nextEnabled,
      local_notification_ids: nextIds,
    })
    .eq('id', reminder.id)
    .select('*')
    .single();

  if (error) throw error;
  return data as Reminder;
}

export async function deleteReminder(reminder: Reminder): Promise<void> {
  await cancelScheduledNotifications(reminder.local_notification_ids ?? []);
  const { error } = await supabase.from('reminders').delete().eq('id', reminder.id);
  if (error) throw error;
}
