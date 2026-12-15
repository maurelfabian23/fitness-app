import * as Notifications from 'expo-notifications';
import type { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDERS_CHANNEL_ID = 'reminders';

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Ignore if notifications runtime is unavailable in current host
  }
}

export async function ensureRemindersChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
      name: 'Recordatorios fitness',
      importance: 5 as AndroidImportance, // AndroidImportance.DEFAULT
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#D2FF57',
    });
  } catch {
    // Ignore channel errors on unsupported hosts
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await ensureRemindersChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export function isoWeekdayToExpoWeekday(isoDay: number): number {
  // ISO: 1 (Mon)..7 (Sun) -> Expo: 1 (Sun), 2 (Mon)..7 (Sat)
  return (isoDay % 7) + 1;
}

export async function scheduleReminderNotifications(params: {
  title: string;
  time_local: string;
  days_of_week: number[];
}): Promise<string[]> {
  if (Platform.OS === 'web') return [];

  const [hourStr, minStr] = params.time_local.split(':');
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return [];

  const granted = await requestNotificationPermissions();
  if (!granted) return [];

  const scheduledIds: string[] = [];
  for (const isoDay of params.days_of_week) {
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: params.title,
          body: 'Es momento de registrar tu progreso en Fitness App.',
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: isoWeekdayToExpoWeekday(isoDay),
          hour,
          minute,
          ...(Platform.OS === 'android' ? { channelId: REMINDERS_CHANNEL_ID } : {}),
        },
      });
      scheduledIds.push(id);
    } catch {
      // Continue gracefully if scheduling is unavailable in Expo Go
    }
  }

  return scheduledIds;
}

export async function cancelScheduledNotifications(ids: string[]): Promise<void> {
  if (Platform.OS === 'web' || !ids || ids.length === 0) return;
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // Ignore missing or already-cancelled notification IDs
    }
  }
}
