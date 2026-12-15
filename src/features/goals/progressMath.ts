import type { DotCalendarMonth } from '@/src/components/DotCalendar';
import type { WeeklyBarItem } from '@/src/components/WeeklyBars';
import { toLocalISODate } from '@/src/features/diet/nutrition';
import type { WeightLog } from '@/src/types/database';

export type WeightRange = '7d' | '30d' | 'all';

export interface WeeklyAdherenceSummary {
  bars: WeeklyBarItem[];
  daysOnTarget: number;
  daysLogged: number;
  averageKcal: number;
}

export interface WeightPoint {
  log_date: string;
  weight_kg: number;
}

export interface WeightTrendSummary {
  points: WeightPoint[];
  latestKg: number | null;
  startKg: number | null;
  deltaKg: number | null;
  minKg: number | null;
  maxKg: number | null;
}

const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;
const MONTH_SHORT_LABELS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

function isWithinTargetBand(kcal: number, target: number): boolean {
  if (kcal <= 0 || target <= 0) return false;
  return Math.abs(kcal - target) / target <= 0.15;
}

/**
 * Builds Monday-to-Sunday adherence bars and weekly averages from daily kcal totals.
 */
export function buildWeeklyAdherenceBars(
  dailyKcalByDate: Record<string, number>,
  kcalTarget: number,
  referenceDate: Date = new Date()
): WeeklyAdherenceSummary {
  const safeTarget = kcalTarget > 0 ? kcalTarget : 2000;
  const todayISO = toLocalISODate(referenceDate);

  // Convert JS getDay() (0=Sun..6=Sat) to Monday-based offset (0=Mon..6=Sun)
  const mondayOffset = (referenceDate.getDay() + 6) % 7;
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - mondayOffset
  );

  const bars: WeeklyBarItem[] = [];
  let daysLogged = 0;
  let daysOnTarget = 0;
  let totalKcal = 0;

  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
    const iso = toLocalISODate(dayDate);
    const kcal = Number(dailyKcalByDate[iso]) || 0;
    const pct = kcal > 0 ? Math.min(100, Math.round((kcal / safeTarget) * 100)) : 0;

    if (kcal > 0) {
      daysLogged += 1;
      totalKcal += kcal;
      if (isWithinTargetBand(kcal, safeTarget)) {
        daysOnTarget += 1;
      }
    }

    bars.push({
      day: WEEKDAY_LABELS[i],
      pct,
      active: iso === todayISO,
    });
  }

  return {
    bars,
    daysOnTarget,
    daysLogged,
    averageKcal: daysLogged > 0 ? Math.round(totalKcal / daysLogged) : 0,
  };
}

/**
 * Builds the last 3 calendar months for DotCalendar with active (logged) and
 * highlight (within +-15% kcal target) days.
 */
export function buildThreeMonthDotCalendar(
  dailyKcalByDate: Record<string, number>,
  kcalTarget: number,
  referenceDate: Date = new Date()
): DotCalendarMonth[] {
  const safeTarget = kcalTarget > 0 ? kcalTarget : 2000;
  const months: DotCalendarMonth[] = [];

  for (let offset = 2; offset >= 0; offset--) {
    const firstOfMonth = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() - offset,
      1
    );
    const year = firstOfMonth.getFullYear();
    const monthIdx = firstOfMonth.getMonth();
    const totalDays = new Date(year, monthIdx + 1, 0).getDate();

    const activeDays: number[] = [];
    const highlightDays: number[] = [];

    for (let day = 1; day <= totalDays; day++) {
      const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const kcal = Number(dailyKcalByDate[iso]) || 0;
      if (kcal > 0) {
        activeDays.push(day);
        if (isWithinTargetBand(kcal, safeTarget)) {
          highlightDays.push(day);
        }
      }
    }

    months.push({
      label: MONTH_SHORT_LABELS[monthIdx],
      totalDays,
      activeDays,
      highlightDays,
    });
  }

  return months;
}

/**
 * Filters, sorts ascending, and summarizes body-weight trend for 7d / 30d / all.
 */
export function summarizeWeightTrend(
  logs: Pick<WeightLog, 'log_date' | 'weight_kg'>[],
  range: WeightRange,
  referenceDate: Date = new Date()
): WeightTrendSummary {
  const sorted = [...logs]
    .map((l) => ({
      log_date: l.log_date,
      weight_kg: Number(l.weight_kg),
    }))
    .filter((l) => Number.isFinite(l.weight_kg) && l.weight_kg > 0)
    .sort((a, b) => a.log_date.localeCompare(b.log_date));

  let filtered = sorted;
  if (range !== 'all') {
    const daysBack = range === '7d' ? 6 : 29;
    const cutoffDate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - daysBack
    );
    const cutoffISO = toLocalISODate(cutoffDate);
    filtered = sorted.filter((l) => l.log_date >= cutoffISO);
  }

  if (filtered.length === 0) {
    return {
      points: [],
      latestKg: sorted.length > 0 ? sorted[sorted.length - 1].weight_kg : null,
      startKg: null,
      deltaKg: null,
      minKg: null,
      maxKg: null,
    };
  }

  const startKg = filtered[0].weight_kg;
  const latestKg = filtered[filtered.length - 1].weight_kg;
  const deltaKg = Math.round((latestKg - startKg) * 10) / 10;

  let minKg = filtered[0].weight_kg;
  let maxKg = filtered[0].weight_kg;
  for (const p of filtered) {
    if (p.weight_kg < minKg) minKg = p.weight_kg;
    if (p.weight_kg > maxKg) maxKg = p.weight_kg;
  }

  return {
    points: filtered,
    latestKg,
    startKg,
    deltaKg,
    minKg,
    maxKg,
  };
}
