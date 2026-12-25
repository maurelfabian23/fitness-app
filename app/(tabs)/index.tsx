import { useRouter } from 'expo-router';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Droplets,
  Flame,
  Minus,
  Plus,
  SlidersHorizontal,
  Trophy,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  View,
} from 'react-native';

import { ActivityRings } from '@/src/components/ActivityRings';
import { AppText } from '@/src/components/AppText';
import { BentoGrid } from '@/src/components/BentoGrid';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { BentoReveal, ScalePressable } from '@/src/components/Motion';
import { ProgressBar } from '@/src/components/ProgressBar';
import { Screen } from '@/src/components/Screen';
import { SectionHeader } from '@/src/components/SectionHeader';
import { useAuth } from '@/src/features/auth/AuthProvider';
import {
  useCopyYesterday,
  useDailyLog,
  useDeleteLogItem,
  useToggleLogItem,
  useUpdateLogItemQuantity,
  useUpdateWater,
} from '@/src/features/diet/hooks';
import {
  parseLocalISODate,
  scaleExistingLogItem,
  shiftISODate,
  summarizeDailyItems,
  toLocalISODate,
} from '@/src/features/diet/nutrition';
import { useApplyDietPlan, useDietPlans } from '@/src/features/diet/plansHooks';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from '@/src/features/diet/types';
import type { CardSpan } from '@/src/features/settings/types';
import { hapticLight, hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { DailyLogItem } from '@/src/types/database';

function formatDateSpanish(isoDate: string): string {
  const date = parseLocalISODate(isoDate);
  const days = [
    'Domingo',
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
  ];
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  return `${days[date.getDay()]}, ${date.getDate()} de ${months[date.getMonth()]}`;
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) return 'FA';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function TodayScreen() {
  const { profile } = useAuth();
  const { colors, layouts } = useAppTheme();
  const router = useRouter();

  const todayISO = toLocalISODate();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [bannerMsg, setBannerMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Edit logged item modal
  const [editingItem, setEditingItem] = useState<DailyLogItem | null>(null);
  const [editQtyInput, setEditQtyInput] = useState('100');
  const [editError, setEditError] = useState<string | null>(null);

  // Apply diet plan modal
  const [applyModalVisible, setApplyModalVisible] = useState(false);

  const dailyLogQuery = useDailyLog(selectedDate);
  const dietPlansQuery = useDietPlans();
  const updateWaterMutation = useUpdateWater(selectedDate);
  const toggleItemMutation = useToggleLogItem(selectedDate);
  const updateQtyMutation = useUpdateLogItemQuantity(selectedDate);
  const deleteItemMutation = useDeleteLogItem(selectedDate);
  const copyYesterdayMutation = useCopyYesterday(selectedDate);
  const applyPlanMutation = useApplyDietPlan(selectedDate);

  const summary = useMemo(
    () => summarizeDailyItems(dailyLogQuery.data?.items ?? []),
    [dailyLogQuery.data?.items]
  );

  const kcalCurrent = Math.round(summary.kcal);
  const proteinCurrent = Math.round(summary.protein_g);
  const carbsCurrent = Math.round(summary.carbs_g);
  const fatCurrent = Math.round(summary.fat_g);
  const waterCurrent = dailyLogQuery.data?.log?.water_ml ?? 0;

  const kcalTarget = profile?.kcal_target ?? 2000;
  const proteinTarget = profile?.protein_target_g ?? 150;
  const carbsTarget = profile?.carbs_target_g ?? 200;
  const fatTarget = profile?.fat_target_g ?? 65;
  const waterTarget = profile?.water_target_ml ?? 2500;

  const kcalRemaining = kcalTarget - kcalCurrent;
  const kcalPct = Math.min(100, Math.round((kcalCurrent / Math.max(1, kcalTarget)) * 100));

  const firstName = profile?.full_name?.trim().split(' ')[0];
  const initials = getInitials(profile?.full_name);
  const isToday = selectedDate === todayISO;

  const openEditModal = (item: DailyLogItem) => {
    setEditError(null);
    setEditingItem(item);
    setEditQtyInput(String(Math.round(Number(item.quantity_g) || 100)));
  };

  const parsedEditQty = Number(editQtyInput.replace(',', '.')) || 0;
  const editPreview = useMemo(() => {
    if (!editingItem) return null;
    return scaleExistingLogItem(editingItem, parsedEditQty);
  }, [editingItem, parsedEditQty]);

  const handleSaveEditQty = async () => {
    if (!editingItem) return;
    setEditError(null);
    if (!Number.isFinite(parsedEditQty) || parsedEditQty <= 0) {
      setEditError('Ingresa una cantidad mayor a 0 g.');
      return;
    }
    try {
      await updateQtyMutation.mutateAsync({
        item: editingItem,
        newQuantityG: parsedEditQty,
      });
      hapticSuccess();
      setEditingItem(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'No se pudo actualizar la cantidad.'
      );
    }
  };

  const handleDeleteEditingItem = async () => {
    if (!editingItem) return;
    try {
      await deleteItemMutation.mutateAsync(editingItem.id);
      hapticLight();
      setEditingItem(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'No se pudo eliminar el registro.'
      );
    }
  };

  const handleCopyYesterday = async () => {
    setBannerMsg(null);
    try {
      const count = await copyYesterdayMutation.mutateAsync();
      hapticSuccess();
      setBannerMsg({
        type: 'success',
        text: `Se copiaron ${count} ${count === 1 ? 'alimento' : 'alimentos'} del día anterior.`,
      });
    } catch (err) {
      setBannerMsg({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No pudimos copiar las comidas de ayer.',
      });
    }
  };

  const handleApplyPlan = async (planId: string, planName: string) => {
    setBannerMsg(null);
    try {
      const count = await applyPlanMutation.mutateAsync(planId);
      hapticSuccess();
      setApplyModalVisible(false);
      setBannerMsg({
        type: 'success',
        text: `Plan "${planName}" aplicado (${count} elementos pendientes por marcar).`,
      });
    } catch (err) {
      setApplyModalVisible(false);
      setBannerMsg({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No pudimos aplicar el plan seleccionado.',
      });
    }
  };

  const renderDashboardCard = (id: string, resolvedSpan: CardSpan) => {
    const isFull = resolvedSpan === 'full';

    switch (id) {
      case 'daily_activity':
        return (
          <Card>
            <View className="mb-3 flex-row items-center justify-between">
              <AppText weight="bold" className="text-base text-text-primary">
                Actividad diaria
              </AppText>
              {dailyLogQuery.isFetching ? (
                <ActivityIndicator size="small" color={colors.accentFg} />
              ) : (
                <Pressable onPress={() => router.push('/(tabs)/progress')}>
                  <AppText weight="semibold" className="text-xs text-accent-fg">
                    Ver todo
                  </AppText>
                </Pressable>
              )}
            </View>

            <View className="flex-row items-center justify-between gap-4">
              <View className="flex-1 gap-3">
                <View>
                  <View className="flex-row items-center gap-2">
                    <View className="h-3 w-1 rounded-full bg-lime-accent" />
                    <AppText weight="medium" className="text-xs text-text-secondary">
                      Calorías
                    </AppText>
                  </View>
                  <AppText weight="bold" tabular className="mt-0.5 text-lg text-text-primary">
                    {kcalCurrent}{' '}
                    <AppText weight="regular" tabular className="text-xs text-text-secondary">
                      / {kcalTarget} kcal
                    </AppText>
                  </AppText>
                </View>

                <View>
                  <View className="flex-row items-center gap-2">
                    <View
                      className="h-3 w-1 rounded-full"
                      style={{ backgroundColor: colors.protein }}
                    />
                    <AppText weight="medium" className="text-xs text-text-secondary">
                      Proteína
                    </AppText>
                  </View>
                  <AppText weight="bold" tabular className="mt-0.5 text-lg text-text-primary">
                    {proteinCurrent}{' '}
                    <AppText weight="regular" tabular className="text-xs text-text-secondary">
                      / {proteinTarget} g
                    </AppText>
                  </AppText>
                </View>

                <View>
                  <View className="flex-row items-center gap-2">
                    <View
                      className="h-3 w-1 rounded-full"
                      style={{ backgroundColor: colors.water }}
                    />
                    <AppText weight="medium" className="text-xs text-text-secondary">
                      Hidratación
                    </AppText>
                  </View>
                  <AppText weight="bold" tabular className="mt-0.5 text-lg text-text-primary">
                    {(waterCurrent / 1000).toFixed(2)}{' '}
                    <AppText weight="regular" tabular className="text-xs text-text-secondary">
                      / {(waterTarget / 1000).toFixed(1)} L
                    </AppText>
                  </AppText>
                </View>
              </View>

              <ActivityRings
                caloriesPct={(kcalCurrent / Math.max(1, kcalTarget)) * 100}
                proteinPct={(proteinCurrent / Math.max(1, proteinTarget)) * 100}
                waterPct={(waterCurrent / Math.max(1, waterTarget)) * 100}
                size={122}
              />
            </View>
          </Card>
        );

      case 'calories':
        return (
          <Card className={isFull ? '' : 'flex-grow justify-between'}>
            <View className={`flex-row items-center justify-between ${isFull ? 'mb-3' : 'mb-4'}`}>
              <View className="flex-row items-center gap-2">
                <Flame size={19} color={colors.accentFg} />
                {isFull ? (
                  <AppText weight="bold" className="text-base text-text-primary">
                    Balance calórico
                  </AppText>
                ) : null}
              </View>
              <View className="rounded-full bg-surface-elevated px-2.5 py-1">
                <AppText
                  weight="semibold"
                  className={`text-[10px] ${
                    kcalRemaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-accent-fg'
                  }`}
                >
                  {kcalRemaining < 0 ? 'Excedido' : 'Meta'}
                </AppText>
              </View>
            </View>

            {isFull ? (
              <View className="flex-row items-end justify-between gap-4">
                <View>
                  <AppText
                    weight="extrabold"
                    tabular
                    className={`text-3xl ${
                      kcalRemaining < 0 ? 'text-rose-500 dark:text-rose-400' : 'text-text-primary'
                    }`}
                  >
                    {Math.abs(kcalRemaining)}
                    <AppText weight="medium" className="text-sm text-text-secondary">
                      {' '}
                      kcal
                    </AppText>
                  </AppText>
                  <AppText weight="semibold" className="mt-1 text-xs text-text-primary">
                    {kcalRemaining < 0 ? 'Sobre la meta' : 'Disponibles hoy'}
                  </AppText>
                </View>
                <View className="items-end">
                  <AppText weight="semibold" tabular className="text-xs text-text-primary">
                    {kcalCurrent} / {kcalTarget} kcal
                  </AppText>
                  <AppText tabular className="mt-0.5 text-[11px] text-accent-fg">
                    {kcalPct}% completado
                  </AppText>
                </View>
              </View>
            ) : (
              <View>
                <AppText
                  weight="extrabold"
                  tabular
                  className={`text-3xl ${
                    kcalRemaining < 0 ? 'text-rose-500 dark:text-rose-400' : 'text-text-primary'
                  }`}
                >
                  {Math.abs(kcalRemaining)}
                  <AppText weight="medium" className="text-sm text-text-secondary">
                    {' '}
                    kcal
                  </AppText>
                </AppText>
                <AppText weight="semibold" className="mt-1 text-xs text-text-primary">
                  {kcalRemaining < 0 ? 'Sobre la meta' : 'Disponibles hoy'}
                </AppText>
                <AppText tabular className="mt-0.5 text-[11px] text-text-secondary">
                  Objetivo {kcalTarget} kcal
                </AppText>
              </View>
            )}
          </Card>
        );

      case 'hydration':
        return (
          <Card className={isFull ? '' : 'flex-grow justify-between'}>
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Droplets size={19} color={colors.water} />
                {isFull ? (
                  <AppText weight="bold" className="text-base text-text-primary">
                    Hidratación
                  </AppText>
                ) : null}
              </View>
              {waterCurrent > 0 ? (
                <ScalePressable
                  accessibilityRole="button"
                  accessibilityLabel="Restar 250 ml de agua"
                  hitSlop={10}
                  disabled={updateWaterMutation.isPending}
                  onPress={() => updateWaterMutation.mutate(-250)}
                  className="h-8 w-8 items-center justify-center rounded-full bg-surface-elevated active:bg-border-subtle"
                >
                  <Minus size={14} color={colors.textSecondary} />
                </ScalePressable>
              ) : null}
            </View>

            {isFull ? (
              <View className="flex-row items-center justify-between gap-4">
                <View>
                  <AppText weight="extrabold" tabular className="text-3xl text-text-primary">
                    {waterCurrent}
                    <AppText weight="medium" className="text-sm text-text-secondary">
                      {' '}
                      ml
                    </AppText>
                  </AppText>
                  <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                    Meta {waterTarget} ml
                  </AppText>
                </View>

                <View className="flex-row gap-2">
                  <ScalePressable
                    haptic="none"
                    accessibilityRole="button"
                    disabled={updateWaterMutation.isPending}
                    onPress={() => {
                      hapticSuccess();
                      updateWaterMutation.mutate(250);
                    }}
                    className="items-center rounded-full bg-blue-500/20 px-4 py-2 active:bg-blue-500/35"
                  >
                    <AppText
                      weight="bold"
                      tabular
                      className="text-xs text-blue-600 dark:text-blue-300"
                    >
                      +250 ml
                    </AppText>
                  </ScalePressable>
                  <ScalePressable
                    haptic="none"
                    accessibilityRole="button"
                    disabled={updateWaterMutation.isPending}
                    onPress={() => {
                      hapticSuccess();
                      updateWaterMutation.mutate(500);
                    }}
                    className="items-center rounded-full bg-lime-accent/15 px-4 py-2 active:bg-lime-accent/30"
                  >
                    <AppText weight="bold" tabular className="text-xs text-accent-fg">
                      +500 ml
                    </AppText>
                  </ScalePressable>
                </View>
              </View>
            ) : (
              <View>
                <AppText weight="extrabold" tabular className="text-2xl text-text-primary">
                  {waterCurrent}
                  <AppText weight="medium" className="text-xs text-text-secondary">
                    {' '}
                    ml
                  </AppText>
                </AppText>
                <AppText tabular className="mt-0.5 text-[11px] text-text-secondary">
                  Meta {waterTarget} ml
                </AppText>

                <View className="mt-3 flex-row gap-1.5">
                  <ScalePressable
                    containerClassName="flex-1"
                    haptic="none"
                    accessibilityRole="button"
                    disabled={updateWaterMutation.isPending}
                    onPress={() => {
                      hapticSuccess();
                      updateWaterMutation.mutate(250);
                    }}
                    className="items-center rounded-full bg-blue-500/20 py-1.5 active:bg-blue-500/35"
                  >
                    <AppText
                      weight="bold"
                      tabular
                      className="text-[11px] text-blue-600 dark:text-blue-300"
                    >
                      +250
                    </AppText>
                  </ScalePressable>
                  <ScalePressable
                    containerClassName="flex-1"
                    haptic="none"
                    accessibilityRole="button"
                    disabled={updateWaterMutation.isPending}
                    onPress={() => {
                      hapticSuccess();
                      updateWaterMutation.mutate(500);
                    }}
                    className="items-center rounded-full bg-lime-accent/15 py-1.5 active:bg-lime-accent/30"
                  >
                    <AppText weight="bold" tabular className="text-[11px] text-accent-fg">
                      +500
                    </AppText>
                  </ScalePressable>
                </View>
              </View>
            )}
          </Card>
        );

      case 'macros':
        return (
          <Card className={isFull ? 'gap-3.5' : 'flex-grow justify-between gap-2.5'}>
            <View className="flex-row items-center justify-between gap-2">
              <AppText weight="bold" className={`${isFull ? 'text-base' : 'text-sm'} text-text-primary`}>
                {isFull ? 'Macronutrientes' : 'Macros'}
              </AppText>
              <AppText tabular className={`${isFull ? 'text-xs' : 'text-[11px]'} text-text-secondary`}>
                {kcalPct}%
              </AppText>
            </View>
            <ProgressBar
              label={isFull ? 'Proteína' : 'Prot'}
              current={proteinCurrent}
              target={proteinTarget}
              barColor={colors.protein}
            />
            <ProgressBar
              label={isFull ? 'Carbohidratos' : 'Carbs'}
              current={carbsCurrent}
              target={carbsTarget}
              barColor={colors.carbs}
            />
            <ProgressBar
              label={isFull ? 'Grasas' : 'Grasas'}
              current={fatCurrent}
              target={fatTarget}
              barColor={colors.fat}
            />
          </Card>
        );

      case 'meals':
        return (
          <View className="mt-1">
            <SectionHeader
              title="Comidas del día"
              subtitle="Toca para editar o marcar"
              rightSlot={
                <View className="flex-row items-center gap-2">
                  <ScalePressable
                    accessibilityRole="button"
                    accessibilityLabel="Aplicar plan de dieta"
                    hitSlop={6}
                    onPress={() => setApplyModalVisible(true)}
                    className="flex-row items-center gap-1 rounded-full border border-lime-accent/40 bg-lime-accent/15 px-3 py-1.5 active:bg-lime-accent/25"
                  >
                    <ClipboardList size={13} color={colors.accentFg} />
                    <AppText weight="semibold" className="text-xs text-accent-fg">
                      Plan
                    </AppText>
                  </ScalePressable>
                  <ScalePressable
                    accessibilityRole="button"
                    accessibilityLabel="Copiar comidas de ayer"
                    hitSlop={6}
                    disabled={copyYesterdayMutation.isPending}
                    onPress={handleCopyYesterday}
                    className="flex-row items-center gap-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 active:bg-surface-elevated"
                  >
                    {copyYesterdayMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.accentFg} />
                    ) : (
                      <Copy size={13} color={colors.accentFg} />
                    )}
                    <AppText weight="semibold" className="text-xs text-accent-fg">
                      Ayer
                    </AppText>
                  </ScalePressable>
                </View>
              }
            />

            {dailyLogQuery.isError ? (
              <Card className="mb-3 gap-3 border-rose-500/30 bg-rose-500/10">
                <AppText className="text-xs text-rose-600 dark:text-rose-400">
                  No pudimos cargar tus comidas de este día. Revisa tu conexión e intenta de nuevo.
                </AppText>
                <Button
                  title="Reintentar"
                  variant="secondary"
                  onPress={() => dailyLogQuery.refetch()}
                />
              </Card>
            ) : null}

            {bannerMsg ? (
              <View
                className={`mb-3 flex-row items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
                  bannerMsg.type === 'success'
                    ? 'border-lime-accent/30 bg-lime-accent/10'
                    : 'border-rose-500/30 bg-rose-500/10'
                }`}
              >
                <AppText
                  className={`flex-1 pr-2 text-xs ${
                    bannerMsg.type === 'success'
                      ? 'text-accent-fg'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {bannerMsg.text}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar aviso"
                  hitSlop={12}
                  onPress={() => setBannerMsg(null)}
                >
                  <X size={14} color={colors.textSecondary} />
                </Pressable>
              </View>
            ) : null}

            <View className="gap-3">
              {MEAL_TYPE_ORDER.map((mealType) => {
                const mealGroup = summary.byMeal[mealType];
                const mealKcal = Math.round(mealGroup.kcal);

                return (
                  <Card key={mealType} className="gap-3">
                    <View className="flex-row items-center justify-between">
                      <View>
                        <AppText weight="bold" className="text-base text-text-primary">
                          {MEAL_TYPE_LABELS[mealType]}
                        </AppText>
                        <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                          {mealGroup.items.length === 0
                            ? 'Sin alimentos registrados aún'
                            : `${mealGroup.items.length} ${
                                mealGroup.items.length === 1 ? 'alimento' : 'alimentos'
                              }`}
                        </AppText>
                      </View>

                      <View className="flex-row items-center gap-2.5">
                        <View className="rounded-full bg-surface-elevated px-3 py-1">
                          <AppText
                            weight="semibold"
                            tabular
                            className={`text-xs ${
                              mealKcal > 0 ? 'text-text-primary' : 'text-text-secondary'
                            }`}
                          >
                            {mealKcal} kcal
                          </AppText>
                        </View>
                        <ScalePressable
                          accessibilityRole="button"
                          accessibilityLabel={`Agregar a ${MEAL_TYPE_LABELS[mealType]}`}
                          hitSlop={6}
                          onPress={() =>
                            router.push({
                              pathname: '/food/add',
                              params: { mealType, date: selectedDate },
                            })
                          }
                          className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15 active:bg-lime-accent/30"
                        >
                          <Plus size={17} color={colors.accentFg} />
                        </ScalePressable>
                      </View>
                    </View>

                    {mealGroup.items.length > 0 ? (
                      <View className="gap-2 border-t border-border-subtle pt-3">
                        {mealGroup.items.map((item) => (
                          <View
                            key={item.id}
                            className="flex-row items-center justify-between gap-2.5 rounded-2xl bg-surface-elevated px-3 py-2.5"
                          >
                            <Pressable
                              accessibilityRole="checkbox"
                              accessibilityLabel={`Marcar ${item.name_snapshot} como ${item.is_completed ? 'pendiente' : 'consumido'}`}
                              accessibilityState={{ checked: item.is_completed }}
                              hitSlop={10}
                              onPress={() => {
                                hapticSelection();
                                toggleItemMutation.mutate({
                                  itemId: item.id,
                                  isCompleted: !item.is_completed,
                                });
                              }}
                              className={`h-6 w-6 items-center justify-center rounded-full border ${
                                item.is_completed
                                  ? 'border-lime-accent bg-lime-accent'
                                  : 'border-border-subtle bg-surface'
                              }`}
                            >
                              {item.is_completed ? (
                                <Check size={14} color={colors.onAccent} strokeWidth={3} />
                              ) : null}
                            </Pressable>

                            <Pressable
                              onPress={() => openEditModal(item)}
                              className="flex-1"
                            >
                              <AppText
                                weight="semibold"
                                numberOfLines={1}
                                className={`text-sm ${
                                  item.is_completed
                                    ? 'text-text-primary'
                                    : 'text-text-muted line-through'
                                }`}
                              >
                                {item.name_snapshot}
                              </AppText>
                              <View className="mt-0.5 flex-row flex-wrap gap-x-2.5">
                                <AppText tabular className="text-[11px] text-text-secondary">
                                  {Math.round(Number(item.quantity_g))}g
                                </AppText>
                                <AppText tabular className="text-[11px] text-text-secondary">
                                  P {item.protein_g}g
                                </AppText>
                                <AppText tabular className="text-[11px] text-text-secondary">
                                  C {item.carbs_g}g
                                </AppText>
                                <AppText tabular className="text-[11px] text-text-secondary">
                                  G {item.fat_g}g
                                </AppText>
                              </View>
                            </Pressable>

                            <Pressable onPress={() => openEditModal(item)}>
                              <AppText
                                weight="bold"
                                tabular
                                className={`text-xs ${
                                  item.is_completed ? 'text-accent-fg' : 'text-text-muted'
                                }`}
                              >
                                {Math.round(Number(item.kcal))} kcal
                              </AppText>
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={dailyLogQuery.isRefetching}
          onRefresh={() => {
            dailyLogQuery.refetch();
            dietPlansQuery.refetch();
          }}
          tintColor={colors.accentFg}
          colors={[colors.accentFg]}
        />
      }
    >
      {/* Header */}
      <BentoReveal index={0}>
        <View className="mb-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3.5">
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Abrir perfil"
              onPress={() => router.push('/(tabs)/profile')}
              className="h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated"
            >
              <AppText weight="bold" className="text-sm text-accent-fg">
                {initials}
              </AppText>
            </ScalePressable>
            <View>
              <AppText weight="bold" className="text-xl text-text-primary">
                Hola{firstName ? `, ${firstName}` : ''}
              </AppText>
              <AppText className="mt-0.5 text-xs text-text-secondary">
                {formatDateSpanish(selectedDate)}
              </AppText>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Personalizar tarjetas"
              onPress={() =>
                router.push({ pathname: '/settings', params: { tab: 'today' } })
              }
              className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
            >
              <SlidersHorizontal size={18} color={colors.textSecondary} />
            </ScalePressable>
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Ver progreso"
              onPress={() => router.push('/(tabs)/progress')}
              className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
            >
              <Trophy size={19} color={colors.accentFg} />
            </ScalePressable>
          </View>
        </View>
      </BentoReveal>

      {/* Date Navigation Bar */}
      <BentoReveal index={1}>
        <View className="mb-5 flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface px-2.5 py-2">
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Día anterior"
            hitSlop={8}
            haptic="selection"
            onPress={() => {
              setBannerMsg(null);
              setSelectedDate((prev) => shiftISODate(prev, -1));
            }}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated active:bg-border-subtle"
          >
            <ChevronLeft size={18} color={colors.textPrimary} />
          </ScalePressable>

          <View className="flex-row items-center gap-2">
            <AppText weight="semibold" tabular className="text-xs text-text-primary">
              {isToday ? 'Hoy' : selectedDate}
            </AppText>
            {!isToday ? (
              <ScalePressable
                accessibilityRole="button"
                hitSlop={8}
                haptic="selection"
                onPress={() => {
                  setBannerMsg(null);
                  setSelectedDate(todayISO);
                }}
                className="rounded-full bg-lime-accent/15 px-2.5 py-0.5"
              >
                <AppText weight="bold" className="text-[11px] text-accent-fg">
                  Volver a hoy
                </AppText>
              </ScalePressable>
            ) : null}
          </View>

          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Día siguiente"
            hitSlop={8}
            haptic="selection"
            onPress={() => {
              setBannerMsg(null);
              setSelectedDate((prev) => shiftISODate(prev, 1));
            }}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated active:bg-border-subtle"
          >
            <ChevronRight size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>
      </BentoReveal>

      {/* Customizable Bento Grid */}
      <BentoGrid
        cards={layouts.today}
        renderCard={renderDashboardCard}
        startRevealIndex={2}
      />

      {/* Edit Quantity / Delete Bottom Sheet */}
      <BentoModal
        visible={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
      >
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-lg text-text-primary">
              {editingItem?.name_snapshot}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Editar cantidad registrada
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar editor"
            hitSlop={8}
            onPress={() => setEditingItem(null)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        <Input
          label="Cantidad (g)"
          keyboardType="decimal-pad"
          tabular
          value={editQtyInput}
          onChangeText={setEditQtyInput}
        />

        {editPreview ? (
          <View className="mt-4 flex-row justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-4">
            <View className="items-center">
              <AppText weight="extrabold" tabular className="text-lg text-accent-fg">
                {Math.round(editPreview.kcal)}
              </AppText>
              <AppText className="text-[11px] text-text-secondary">kcal</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {editPreview.protein_g}g
              </AppText>
              <AppText className="text-[11px] text-sky-500 dark:text-sky-400">Proteína</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {editPreview.carbs_g}g
              </AppText>
              <AppText className="text-[11px] text-amber-500 dark:text-amber-400">Carbs</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {editPreview.fat_g}g
              </AppText>
              <AppText className="text-[11px] text-rose-500 dark:text-rose-400">Grasas</AppText>
            </View>
          </View>
        ) : null}

        {editError ? (
          <AppText className="mt-3 text-xs text-rose-500 dark:text-rose-400">{editError}</AppText>
        ) : null}

        <View className="mt-5 gap-2.5">
          <Button
            title="Guardar cantidad"
            onPress={handleSaveEditQty}
            loading={updateQtyMutation.isPending}
          />
          <Button
            title="Eliminar del día"
            variant="danger"
            disabled={deleteItemMutation.isPending}
            onPress={handleDeleteEditingItem}
          />
        </View>
      </BentoModal>

      {/* Apply Diet Plan Bottom Sheet */}
      <BentoModal
        visible={applyModalVisible}
        onClose={() => setApplyModalVisible(false)}
        contentStyle={{ maxHeight: '75%' }}
      >
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-lg text-text-primary">
              Aplicar plan de dieta
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Cargará sus comidas pendientes por marcar para {selectedDate}
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de plan"
            hitSlop={8}
            onPress={() => setApplyModalVisible(false)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        {dietPlansQuery.isLoading ? (
          <View className="items-center py-8">
            <ActivityIndicator size="small" color={colors.accentFg} />
          </View>
        ) : dietPlansQuery.isError ? (
          <View className="items-center gap-3 py-6">
            <AppText className="text-center text-xs text-rose-600 dark:text-rose-400">
              No pudimos cargar tus planes de dieta.
            </AppText>
            <Button
              className="w-full"
              variant="secondary"
              title="Reintentar"
              onPress={() => dietPlansQuery.refetch()}
            />
          </View>
        ) : (dietPlansQuery.data?.length ?? 0) === 0 ? (
          <View className="items-center py-6">
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-lime-accent/15">
              <ClipboardList size={22} color={colors.accentFg} />
            </View>
            <AppText weight="bold" className="text-base text-text-primary">
              Aún no tienes planes creados
            </AppText>
            <AppText className="mt-1 px-4 text-center text-xs text-text-secondary">
              Crea una plantilla en la pestaña Planes para aplicarla con un toque.
            </AppText>
            <Button
              className="mt-4 w-full"
              title="Ir a Planes"
              onPress={() => {
                setApplyModalVisible(false);
                router.push('/(tabs)/plans');
              }}
            />
          </View>
        ) : (
          <FlatList
            data={dietPlansQuery.data ?? []}
            keyExtractor={(plan) => plan.id}
            showsVerticalScrollIndicator={false}
            contentContainerClassName="gap-2.5 pb-4"
            renderItem={({ item: plan }) => (
              <ScalePressable
                disabled={applyPlanMutation.isPending || plan.items.length === 0}
                onPress={() => handleApplyPlan(plan.id, plan.name)}
                className={`rounded-2xl border p-4 ${
                  plan.items.length === 0
                    ? 'border-border-subtle bg-surface-elevated opacity-45'
                    : plan.is_active
                      ? 'border-lime-accent/40 bg-lime-accent/10 active:bg-lime-accent/20'
                      : 'border-border-subtle bg-surface-elevated active:bg-border-subtle'
                }`}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <AppText
                    weight="bold"
                    className="flex-1 text-sm text-text-primary"
                    numberOfLines={1}
                  >
                    {plan.name}
                  </AppText>
                  {plan.is_active ? (
                    <View className="rounded-full bg-lime-accent px-2.5 py-0.5">
                      <AppText weight="bold" className="text-[10px] text-on-accent">
                        Activo
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <View className="mt-1 flex-row flex-wrap gap-x-2.5">
                  <AppText weight="semibold" tabular className="text-xs text-text-primary">
                    {Math.round(plan.totals.kcal)} kcal
                  </AppText>
                  <AppText tabular className="text-xs text-text-secondary">
                    P {plan.totals.protein_g}g
                  </AppText>
                  <AppText tabular className="text-xs text-text-secondary">
                    C {plan.totals.carbs_g}g
                  </AppText>
                  <AppText tabular className="text-xs text-text-secondary">
                    G {plan.totals.fat_g}g
                  </AppText>
                  <AppText tabular className="text-xs text-text-muted">
                    {plan.totals.itemCount}{' '}
                    {plan.totals.itemCount === 1 ? 'elemento' : 'elementos'}
                  </AppText>
                </View>
              </ScalePressable>
            )}
          />
        )}
      </BentoModal>
    </Screen>
  );
}
