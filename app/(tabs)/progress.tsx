import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Award,
  Flame,
  Plus,
  Scale,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { BentoGrid } from '@/src/components/BentoGrid';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { DotCalendar } from '@/src/components/DotCalendar';
import { Input } from '@/src/components/Input';
import { BentoReveal, ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import { WeeklyBars } from '@/src/components/WeeklyBars';
import { WeightChart } from '@/src/components/WeightChart';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { toLocalISODate } from '@/src/features/diet/nutrition';
import { GOAL_LABELS } from '@/src/features/goals/calculator';
import {
  useAdherenceHistory,
  useDeleteWeightLog,
  useUpsertWeightLog,
  useWeightLogs,
} from '@/src/features/goals/progressHooks';
import {
  buildThreeMonthDotCalendar,
  buildWeeklyAdherenceBars,
  summarizeWeightTrend,
  type WeightRange,
} from '@/src/features/goals/progressMath';
import type { CardSpan } from '@/src/features/settings/types';
import { hapticLight, hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export default function ProgressScreen() {
  const { profile } = useAuth();
  const { colors, layouts } = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ openWeight?: string }>();

  const [range, setRange] = useState<WeightRange>('30d');
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [handledOpenToken, setHandledOpenToken] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);

  const weightLogsQuery = useWeightLogs();
  const adherenceQuery = useAdherenceHistory();
  const upsertWeightMutation = useUpsertWeightLog();
  const deleteWeightMutation = useDeleteWeightLog();

  const kcalTarget = profile?.kcal_target ?? 2000;
  const weightLogs = useMemo(
    () => weightLogsQuery.data ?? [],
    [weightLogsQuery.data]
  );
  const dailyKcalMap = useMemo(
    () => adherenceQuery.data ?? {},
    [adherenceQuery.data]
  );

  const weightTrend = useMemo(
    () => summarizeWeightTrend(weightLogs, range),
    [weightLogs, range]
  );

  const weeklySummary = useMemo(
    () => buildWeeklyAdherenceBars(dailyKcalMap, kcalTarget),
    [dailyKcalMap, kcalTarget]
  );

  const calendarMonths = useMemo(
    () => buildThreeMonthDotCalendar(dailyKcalMap, kcalTarget),
    [dailyKcalMap, kcalTarget]
  );

  const totalActiveDays = useMemo(
    () =>
      calendarMonths.reduce((acc, m) => acc + (m.activeDays?.length ?? 0), 0),
    [calendarMonths]
  );

  const isWeightModalVisible =
    manualModalOpen ||
    (Boolean(params.openWeight) && params.openWeight !== handledOpenToken);

  const openWeightModal = () => {
    setWeightError(null);
    setWeightInput(
      weightTrend.latestKg !== null ? String(weightTrend.latestKg) : ''
    );
    setNotesInput('');
    setManualModalOpen(true);
  };

  const closeWeightModal = () => {
    setManualModalOpen(false);
    if (params.openWeight) {
      setHandledOpenToken(params.openWeight);
    }
  };

  const handleSaveWeight = async () => {
    setWeightError(null);
    const parsed = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 20 || parsed > 350) {
      setWeightError('Ingresa un peso válido en kg (20 a 350).');
      return;
    }

    try {
      await upsertWeightMutation.mutateAsync({
        log_date: toLocalISODate(),
        weight_kg: parsed,
        notes: notesInput.trim() || null,
      });
      hapticSuccess();
      closeWeightModal();
    } catch (err) {
      setWeightError(
        err instanceof Error ? err.message : 'No pudimos guardar tu peso.'
      );
    }
  };

  const deltaText =
    weightTrend.deltaKg === null
      ? 'Sin cambio'
      : weightTrend.deltaKg === 0
        ? '0.0 kg'
        : `${weightTrend.deltaKg > 0 ? '+' : ''}${weightTrend.deltaKg.toFixed(1)} kg`;

  const renderProgressCard = (id: string, resolvedSpan: CardSpan) => {
    const isFull = resolvedSpan === 'full';

    switch (id) {
      case 'current_weight':
        return (
          <Card className={isFull ? '' : 'flex-grow justify-between'}>
            <View className="mb-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Scale size={19} color={colors.protein} />
                {isFull ? (
                  <AppText weight="bold" className="text-base text-text-primary">
                    Peso actual
                  </AppText>
                ) : null}
              </View>
              <View className="flex-row items-center gap-1 rounded-full bg-surface-elevated px-2.5 py-1">
                {weightTrend.deltaKg !== null && weightTrend.deltaKg < 0 ? (
                  <TrendingDown size={11} color={colors.accentFg} />
                ) : (
                  <TrendingUp size={11} color={colors.textSecondary} />
                )}
                <AppText weight="semibold" tabular className="text-[10px] text-accent-fg">
                  {deltaText}
                </AppText>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Registrar peso actual"
              onPress={openWeightModal}
              className={isFull ? 'flex-row items-end justify-between' : undefined}
            >
              <AppText weight="extrabold" tabular className="text-3xl text-text-primary">
                {weightTrend.latestKg !== null ? weightTrend.latestKg.toFixed(1) : '--'}
                <AppText weight="medium" className="text-sm text-text-secondary">
                  {' '}
                  kg
                </AppText>
              </AppText>
              <AppText className="mt-1 text-xs text-text-secondary">
                {isFull ? 'Toca para registrar hoy' : 'Peso actual (toca para actualizar)'}
              </AppText>
            </Pressable>
          </Card>
        );

      case 'daily_goal':
        return (
          <Card className={isFull ? '' : 'flex-grow justify-between'}>
            <View className="mb-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Flame size={19} color={colors.accentFg} />
                {isFull ? (
                  <AppText weight="bold" className="text-base text-text-primary">
                    Meta diaria
                  </AppText>
                ) : null}
              </View>
              <View className="rounded-full bg-surface-elevated px-2.5 py-1">
                <AppText weight="semibold" className="text-[10px] text-text-secondary">
                  {profile?.goal_type
                    ? GOAL_LABELS[profile.goal_type].split(' ')[0]
                    : 'Meta'}
                </AppText>
              </View>
            </View>
            <View className={isFull ? 'flex-row items-end justify-between' : undefined}>
              <AppText weight="extrabold" tabular className="text-3xl text-text-primary">
                {kcalTarget}
                <AppText weight="medium" className="text-sm text-text-secondary">
                  {' '}
                  kcal
                </AppText>
              </AppText>
              <AppText className="mt-1 text-xs text-text-secondary">
                {isFull
                  ? `Promedio semanal: ${weeklySummary.averageKcal} kcal`
                  : `Prom. semanal: ${weeklySummary.averageKcal} kcal`}
              </AppText>
            </View>
          </Card>
        );

      case 'weight_chart':
        return (
          <Card className="gap-4">
            <View className="flex-row items-center justify-between gap-2">
              <View>
                <AppText weight="bold" className="text-base text-text-primary">
                  Evolución de peso
                </AppText>
                <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                  {weightTrend.minKg !== null && weightTrend.maxKg !== null
                    ? `Mín ${weightTrend.minKg.toFixed(1)} kg / Máx ${weightTrend.maxKg.toFixed(1)} kg`
                    : 'Registra tu peso periódicamente'}
                </AppText>
              </View>

              <View className="flex-row rounded-full border border-border-subtle bg-surface-elevated p-0.5">
                {(
                  [
                    { key: '7d', label: '7D' },
                    { key: '30d', label: '30D' },
                    { key: 'all', label: 'Todo' },
                  ] as const
                ).map((opt) => {
                  const active = range === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        hapticSelection();
                        setRange(opt.key);
                      }}
                      className={`rounded-full px-3 py-1 ${
                        active ? 'bg-lime-accent' : ''
                      }`}
                    >
                      <AppText
                        weight="bold"
                        className={`text-[11px] ${
                          active ? 'text-on-accent' : 'text-text-secondary'
                        }`}
                      >
                        {opt.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {weightLogsQuery.isLoading ? (
              <View className="items-center py-10">
                <ActivityIndicator size="small" color={colors.accentFg} />
              </View>
            ) : (
              <WeightChart points={weightTrend.points} />
            )}

            {weightLogs.length > 0 ? (
              <View className="gap-2 border-t border-border-subtle pt-3">
                <AppText weight="semibold" className="text-xs text-text-secondary">
                  Últimos registros
                </AppText>
                {weightLogs.slice(0, 4).map((log) => (
                  <View
                    key={log.id}
                    className="flex-row items-center justify-between rounded-2xl bg-surface-elevated px-3.5 py-2.5"
                  >
                    <View>
                      <AppText weight="bold" tabular className="text-sm text-text-primary">
                        {Number(log.weight_kg).toFixed(1)} kg
                      </AppText>
                      <AppText tabular className="text-[11px] text-text-secondary">
                        {log.log_date}
                        {log.notes ? ` · ${log.notes}` : ''}
                      </AppText>
                    </View>
                    <ScalePressable
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar registro de peso del ${log.log_date}`}
                      hitSlop={10}
                      disabled={deleteWeightMutation.isPending}
                      onPress={() => {
                        hapticLight();
                        deleteWeightMutation.mutate(log.id);
                      }}
                      className="h-9 w-9 items-center justify-center rounded-full active:bg-rose-500/15"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </ScalePressable>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        );

      case 'consistency_calendar':
        return (
          <Card className="gap-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-2">
                <AppText weight="bold" className="text-base text-text-primary">
                  Constancia mensual
                </AppText>
                <AppText className="mt-0.5 text-xs text-text-secondary">
                  Sólido: registrado. Acento: en meta (±15%).
                </AppText>
              </View>
              <View className="rounded-full bg-surface-elevated px-3 py-1">
                <AppText weight="semibold" tabular className="text-[11px] text-accent-fg">
                  {totalActiveDays} días
                </AppText>
              </View>
            </View>
            <DotCalendar months={calendarMonths} />
          </Card>
        );

      case 'weekly_summary':
        return (
          <Card className="gap-4">
            <View className="flex-row items-center justify-between">
              <View>
                <AppText weight="bold" className="text-base text-text-primary">
                  Resumen semanal
                </AppText>
                <AppText className="mt-0.5 text-xs text-text-secondary">
                  Adherencia calórica (Lun a Dom)
                </AppText>
              </View>
              <View className="rounded-full bg-surface-elevated px-3 py-1">
                <AppText weight="semibold" tabular className="text-[11px] text-text-primary">
                  {weeklySummary.daysOnTarget}/7 en meta
                </AppText>
              </View>
            </View>

            <WeeklyBars data={weeklySummary.bars} />

            <View className="mt-1 flex-row items-center gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-3.5">
              <Award size={22} color={colors.carbs} />
              <View className="flex-1">
                <AppText weight="bold" className="text-sm text-text-primary">
                  {weeklySummary.daysLogged === 0
                    ? 'Empieza tu racha semanal'
                    : weeklySummary.daysOnTarget >= 4
                      ? 'Buena constancia esta semana'
                      : 'Sigue sumando días consistentes'}
                </AppText>
                <AppText tabular className="mt-0.5 text-xs leading-4 text-text-secondary">
                  {weeklySummary.daysLogged === 0
                    ? 'Registra tus comidas en Hoy para ver tu cumplimiento calórico diario.'
                    : `Has registrado ${weeklySummary.daysLogged} ${
                        weeklySummary.daysLogged === 1 ? 'día' : 'días'
                      } esta semana con promedio de ${weeklySummary.averageKcal} kcal/día.`}
                </AppText>
              </View>
            </View>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={weightLogsQuery.isRefetching || adherenceQuery.isRefetching}
          onRefresh={() => {
            weightLogsQuery.refetch();
            adherenceQuery.refetch();
          }}
          tintColor={colors.accentFg}
          colors={[colors.accentFg]}
        />
      }
    >
      <BentoReveal index={0}>
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <AppText weight="extrabold" className="text-3xl text-text-primary">
              Progreso
            </AppText>
            <AppText className="mt-1 text-sm text-text-secondary">
              Evolución de peso y adherencia a tus metas
            </AppText>
          </View>

          <View className="flex-row items-center gap-2">
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Personalizar tarjetas"
              onPress={() =>
                router.push({ pathname: '/settings', params: { tab: 'progress' } })
              }
              className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
            >
              <SlidersHorizontal size={18} color={colors.textSecondary} />
            </ScalePressable>
            <ScalePressable
              accessibilityRole="button"
              onPress={openWeightModal}
              className="h-11 flex-row items-center gap-1.5 rounded-full bg-lime-accent px-4 active:bg-lime-pressed"
            >
              <Plus size={17} color={colors.onAccent} strokeWidth={2.5} />
              <AppText weight="bold" className="text-xs text-on-accent">
                Peso
              </AppText>
            </ScalePressable>
          </View>
        </View>
      </BentoReveal>

      {weightLogsQuery.isError || adherenceQuery.isError ? (
        <Card className="mb-4 gap-3 border-rose-500/30 bg-rose-500/10">
          <AppText className="text-xs text-rose-600 dark:text-rose-400">
            No pudimos cargar tu historial de progreso. Revisa tu conexión e intenta de nuevo.
          </AppText>
          <Button
            title="Reintentar"
            variant="secondary"
            onPress={() => {
              weightLogsQuery.refetch();
              adherenceQuery.refetch();
            }}
          />
        </Card>
      ) : null}

      <BentoGrid
        cards={layouts.progress}
        renderCard={renderProgressCard}
        startRevealIndex={1}
      />

      {/* Log Weight Bottom Sheet */}
      <BentoModal
        visible={isWeightModalVisible}
        onClose={closeWeightModal}
      >
        <View className="mb-4 flex-row items-center justify-between">
          <View>
            <AppText weight="bold" className="text-xl text-text-primary">
              Registrar peso de hoy
            </AppText>
            <AppText tabular className="mt-0.5 text-xs text-text-secondary">
              {toLocalISODate()}
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar registro de peso"
            hitSlop={8}
            onPress={closeWeightModal}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        <View className="gap-3.5">
          <Input
            label="Peso corporal (kg)"
            keyboardType="decimal-pad"
            tabular
            placeholder="Ej. 74.5"
            value={weightInput}
            onChangeText={setWeightInput}
          />
          <Input
            label="Nota (opcional)"
            placeholder="Ej. En ayunas"
            value={notesInput}
            onChangeText={setNotesInput}
          />

          {weightError ? (
            <AppText className="text-xs text-rose-500 dark:text-rose-400">
              {weightError}
            </AppText>
          ) : null}

          <Button
            title="Guardar peso"
            onPress={handleSaveWeight}
            loading={upsertWeightMutation.isPending}
          />
        </View>
      </BentoModal>
    </Screen>
  );
}
