import { supabase } from '@/src/lib/supabase';
import type { WeightLog } from '@/src/types/database';

export async function listWeightLogs(userId: string): Promise<WeightLog[]> {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(180);

  if (error) throw error;
  return (data as WeightLog[]) ?? [];
}

export async function upsertWeightLog(
  userId: string,
  input: { log_date: string; weight_kg: number; notes?: string | null }
): Promise<WeightLog> {
  if (
    !Number.isFinite(input.weight_kg) ||
    input.weight_kg < 20 ||
    input.weight_kg > 350
  ) {
    throw new Error('Ingresa un peso válido entre 20 y 350 kg.');
  }

  const cleanWeight = Math.round(input.weight_kg * 10) / 10;

  const { data, error } = await supabase
    .from('weight_logs')
    .upsert(
      {
        user_id: userId,
        log_date: input.log_date,
        weight_kg: cleanWeight,
        notes: input.notes?.trim().slice(0, 200) || null,
      },
      { onConflict: 'user_id,log_date' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as WeightLog;
}

export async function deleteWeightLog(logId: string): Promise<void> {
  const { error } = await supabase.from('weight_logs').delete().eq('id', logId);
  if (error) throw error;
}

interface RawDailyAdherenceRow {
  log_date: string;
  daily_log_items?: { kcal: number; is_completed: boolean }[];
}

export async function listDailyAdherenceHistory(
  userId: string,
  fromDateISO: string
): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('daily_logs')
    .select('log_date, daily_log_items (kcal, is_completed)')
    .eq('user_id', userId)
    .gte('log_date', fromDateISO)
    .order('log_date', { ascending: true });

  if (error) throw error;

  const result: Record<string, number> = {};
  for (const row of (data as RawDailyAdherenceRow[]) ?? []) {
    let dayKcal = 0;
    for (const item of row.daily_log_items ?? []) {
      if (item.is_completed) {
        dayKcal += Number(item.kcal) || 0;
      }
    }
    result[row.log_date] = Math.round(dayKcal * 10) / 10;
  }

  return result;
}
