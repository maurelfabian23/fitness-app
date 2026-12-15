import { useLocalSearchParams } from 'expo-router';
import { Award, Flame, Plus, Scale, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { DotCalendar } from '@/src/components/DotCalendar';
import { Input } from '@/src/components/Input';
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

export default function ProgressScreen() {
  const { profile } = useAuth();
  const insets = useSafeAreaInsets();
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

  return (
    <Screen>
      <View className="mb-5 flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <AppText weight="extrabold" className="text-3xl text-white">
            Progreso
          </AppText>
          <AppText className="mt-1 text-sm text-text-secondary">
            Evolución de peso y adherencia a tus metas
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={openWeightModal}
          className="h-11 flex-row items-center gap-1.5 rounded-full bg-lime-accent px-4 active:bg-lime-pressed"
        >
          <Plus size={17} color="#0D0E10" strokeWidth={2.5} />
          <AppText weight="bold" className="text-xs text-obsidian">
            Peso
          </AppText>
        </Pressable>
      </View>

      {/* 2-Column Bento Row */}
      <View className="mb-4 flex-row gap-3">
        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-sky-500/15">
              <Scale size={18} color="#38BDF8" />
            </View>
            <View className="flex-row items-center gap-1 rounded-full bg-surface-elevated px-2.5 py-1">
              {weightTrend.deltaKg !== null && weightTrend.deltaKg < 0 ? (
                <TrendingDown size={11} color="#D2FF57" />
              ) : (
                <TrendingUp size={11} color="#8E929B" />
              )}
              <AppText weight="semibold" tabular className="text-[10px] text-lime-accent">
                {deltaText}
              </AppText>
            </View>
          </View>
          <Pressable onPress={openWeightModal}>
            <AppText weight="extrabold" tabular className="text-3xl text-white">
              {weightTrend.latestKg !== null ? weightTrend.latestKg.toFixed(1) : '--'}
              <AppText weight="medium" className="text-sm text-text-secondary">
                {' '}
                kg
              </AppText>
            </AppText>
            <AppText className="mt-1 text-xs text-text-secondary">
              Peso actual · Toca para actualizar
            </AppText>
          </Pressable>
        </Card>

        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
              <Flame size={18} color="#D2FF57" />
            </View>
            <View className="rounded-full bg-surface-elevated px-2.5 py-1">
              <AppText weight="semibold" className="text-[10px] text-text-secondary">
                {profile?.goal_type
                  ? GOAL_LABELS[profile.goal_type].split(' ')[0]
                  : 'Meta'}
              </AppText>
            </View>
          </View>
          <View>
            <AppText weight="extrabold" tabular className="text-3xl text-white">
              {kcalTarget}
              <AppText weight="medium" className="text-sm text-text-secondary">
                {' '}
                kcal
              </AppText>
            </AppText>
            <AppText className="mt-1 text-xs text-text-secondary">
              Meta diaria · Prom. {weeklySummary.averageKcal} kcal
            </AppText>
          </View>
        </Card>
      </View>

      {/* Weight Evolution Card */}
      <Card className="mb-4 gap-4">
        <View className="flex-row items-center justify-between gap-2">
          <View>
            <AppText weight="bold" className="text-base text-white">
              Evolución de peso
            </AppText>
            <AppText tabular className="mt-0.5 text-xs text-text-secondary">
              {weightTrend.minKg !== null && weightTrend.maxKg !== null
                ? `Mín ${weightTrend.minKg.toFixed(1)} kg · Máx ${weightTrend.maxKg.toFixed(1)} kg`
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
                  onPress={() => setRange(opt.key)}
                  className={`rounded-full px-3 py-1 ${
                    active ? 'bg-lime-accent' : ''
                  }`}
                >
                  <AppText
                    weight="bold"
                    className={`text-[11px] ${
                      active ? 'text-obsidian' : 'text-text-secondary'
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
            <ActivityIndicator size="small" color="#D2FF57" />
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
                  <AppText weight="bold" tabular className="text-sm text-white">
                    {Number(log.weight_kg).toFixed(1)} kg
                  </AppText>
                  <AppText tabular className="text-[11px] text-text-secondary">
                    {log.log_date}
                    {log.notes ? ` · ${log.notes}` : ''}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Eliminar registro de peso"
                  disabled={deleteWeightMutation.isPending}
                  onPress={() => deleteWeightMutation.mutate(log.id)}
                  className="h-8 w-8 items-center justify-center rounded-full bg-surface active:bg-rose-500/20"
                >
                  <Trash2 size={14} color="#FB7185" />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {/* Dot-matrix Consistency Calendar */}
      <Card className="mb-4 gap-4">
        <View className="flex-row items-center justify-between">
          <View>
            <AppText weight="bold" className="text-base text-white">
              Constancia mensual
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Blanco: registrado · Verde lima: dentro de meta (±15%)
            </AppText>
          </View>
          <View className="rounded-full bg-surface-elevated px-3 py-1">
            <AppText weight="semibold" tabular className="text-[11px] text-lime-accent">
              {totalActiveDays} días
            </AppText>
          </View>
        </View>
        <DotCalendar months={calendarMonths} />
      </Card>

      {/* Weekly Bars Card */}
      <Card className="mb-4 gap-4">
        <View className="flex-row items-center justify-between">
          <View>
            <AppText weight="bold" className="text-base text-white">
              Resumen semanal
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Adherencia calórica · Lun a Dom
            </AppText>
          </View>
          <View className="rounded-full bg-surface-elevated px-3 py-1">
            <AppText weight="semibold" tabular className="text-[11px] text-white">
              {weeklySummary.daysOnTarget}/7 en meta
            </AppText>
          </View>
        </View>

        <WeeklyBars data={weeklySummary.bars} />

        <View className="mt-1 flex-row items-center gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-3.5">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-amber-500/15">
            <Award size={20} color="#FBBF24" />
          </View>
          <View className="flex-1">
            <AppText weight="bold" className="text-sm text-white">
              {weeklySummary.daysLogged === 0
                ? 'Empieza tu racha semanal'
                : weeklySummary.daysOnTarget >= 4
                  ? '¡Excelente constancia esta semana!'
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

      {/* Log Weight Bottom Sheet */}
      <Modal
        visible={isWeightModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeWeightModal}
      >
        <View className="flex-1 justify-end bg-black/75">
          <Pressable className="flex-1" onPress={closeWeightModal} />
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
            className="rounded-t-[32px] border-t border-border-subtle bg-surface px-5 pt-5"
          >
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-border-subtle" />
            <View className="mb-4 flex-row items-center justify-between">
              <View>
                <AppText weight="bold" className="text-xl text-white">
                  Registrar peso de hoy
                </AppText>
                <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                  {toLocalISODate()}
                </AppText>
              </View>
              <Pressable
                onPress={closeWeightModal}
                className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
              >
                <X size={18} color="#FFFFFF" />
              </Pressable>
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
                <AppText className="text-xs text-rose-400">{weightError}</AppText>
              ) : null}

              <Button
                title="Guardar peso"
                onPress={handleSaveWeight}
                loading={upsertWeightMutation.isPending}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
