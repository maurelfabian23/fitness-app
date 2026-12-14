import type { ReminderType } from '@/src/types/database';

export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  meal: 'Comida',
  water: 'Hidratación',
  weight: 'Pesaje',
  workout: 'Entrenamiento',
};
