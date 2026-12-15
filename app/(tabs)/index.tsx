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
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityRings } from '@/src/components/ActivityRings';
import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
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
  const router = useRouter();
  const insets = useSafeAreaInsets();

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

  return (
    <Screen>
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3.5">
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            className="h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated"
          >
            <AppText weight="bold" className="text-sm text-lime-accent">
              {initials}
            </AppText>
          </Pressable>
          <View>
            <AppText weight="bold" className="text-xl text-white">
              Hola{firstName ? `, ${firstName}` : ''}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              {formatDateSpanish(selectedDate)}
            </AppText>
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/(tabs)/progress')}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <Trophy size={19} color="#D2FF57" />
        </Pressable>
      </View>

      {/* Date Navigation Bar */}
      <View className="mb-5 flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface px-2.5 py-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Día anterior"
          onPress={() => {
            setBannerMsg(null);
            setSelectedDate((prev) => shiftISODate(prev, -1));
          }}
          className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated active:bg-border-subtle"
        >
          <ChevronLeft size={18} color="#FFFFFF" />
        </Pressable>

        <View className="flex-row items-center gap-2">
          <AppText weight="semibold" tabular className="text-xs text-white">
            {isToday ? 'Hoy' : selectedDate}
          </AppText>
          {!isToday ? (
            <Pressable
              onPress={() => {
                setBannerMsg(null);
                setSelectedDate(todayISO);
              }}
              className="rounded-full bg-lime-accent/15 px-2.5 py-0.5"
            >
              <AppText weight="bold" className="text-[11px] text-lime-accent">
                Volver a hoy
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Día siguiente"
          onPress={() => {
            setBannerMsg(null);
            setSelectedDate((prev) => shiftISODate(prev, 1));
          }}
          className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated active:bg-border-subtle"
        >
          <ChevronRight size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Daily Activity Card */}
      <Card className="mb-4">
        <View className="mb-3 flex-row items-center justify-between">
          <AppText weight="bold" className="text-base text-white">
            Actividad diaria
          </AppText>
          {dailyLogQuery.isFetching ? (
            <ActivityIndicator size="small" color="#D2FF57" />
          ) : (
            <Pressable onPress={() => router.push('/(tabs)/progress')}>
              <AppText weight="semibold" className="text-xs text-lime-accent">
                Ver todo
              </AppText>
            </Pressable>
          )}
        </View>

        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1 gap-3">
            <View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-lime-accent" />
                <AppText weight="medium" className="text-xs text-text-secondary">
                  Calorías
                </AppText>
              </View>
              <AppText weight="bold" tabular className="mt-0.5 text-lg text-white">
                {kcalCurrent}{' '}
                <AppText weight="regular" tabular className="text-xs text-text-secondary">
                  / {kcalTarget} kcal
                </AppText>
              </AppText>
            </View>

            <View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-sky-400" />
                <AppText weight="medium" className="text-xs text-text-secondary">
                  Proteína
                </AppText>
              </View>
              <AppText weight="bold" tabular className="mt-0.5 text-lg text-white">
                {proteinCurrent}{' '}
                <AppText weight="regular" tabular className="text-xs text-text-secondary">
                  / {proteinTarget} g
                </AppText>
              </AppText>
            </View>

            <View>
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-blue-400" />
                <AppText weight="medium" className="text-xs text-text-secondary">
                  Hidratación
                </AppText>
              </View>
              <AppText weight="bold" tabular className="mt-0.5 text-lg text-white">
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

      {/* 2-Column Bento Row */}
      <View className="mb-4 flex-row gap-3">
        <Card className="flex-1 justify-between">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
              <Flame size={18} color="#D2FF57" />
            </View>
            <View className="rounded-full bg-surface-elevated px-2.5 py-1">
              <AppText
                weight="semibold"
                className={`text-[10px] ${
                  kcalRemaining < 0 ? 'text-rose-400' : 'text-lime-accent'
                }`}
              >
                {kcalRemaining < 0 ? 'Excedido' : 'Meta'}
              </AppText>
            </View>
          </View>
          <View>
            <AppText
              weight="extrabold"
              tabular
              className={`text-3xl ${kcalRemaining < 0 ? 'text-rose-400' : 'text-white'}`}
            >
              {Math.abs(kcalRemaining)}
              <AppText weight="medium" className="text-sm text-text-secondary">
                {' '}
                kcal
              </AppText>
            </AppText>
            <AppText weight="semibold" className="mt-1 text-xs text-white">
              {kcalRemaining < 0 ? 'Sobre la meta' : 'Disponibles hoy'}
            </AppText>
            <AppText tabular className="mt-0.5 text-[11px] text-text-secondary">
              Objetivo {kcalTarget} kcal
            </AppText>
          </View>
        </Card>

        <Card className="flex-1 justify-between">
          <View className="mb-3 flex-row items-center justify-between">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-blue-500/15">
              <Droplets size={18} color="#60A5FA" />
            </View>
            {waterCurrent > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Restar 250 ml de agua"
                disabled={updateWaterMutation.isPending}
                onPress={() => updateWaterMutation.mutate(-250)}
                className="h-7 w-7 items-center justify-center rounded-full bg-surface-elevated active:bg-border-subtle"
              >
                <Minus size={13} color="#8E929B" />
              </Pressable>
            ) : null}
          </View>

          <View>
            <AppText weight="extrabold" tabular className="text-2xl text-white">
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
              <Pressable
                accessibilityRole="button"
                disabled={updateWaterMutation.isPending}
                onPress={() => updateWaterMutation.mutate(250)}
                className="flex-1 items-center rounded-full bg-blue-500/20 py-1.5 active:bg-blue-500/35"
              >
                <AppText weight="bold" tabular className="text-[11px] text-blue-300">
                  +250
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={updateWaterMutation.isPending}
                onPress={() => updateWaterMutation.mutate(500)}
                className="flex-1 items-center rounded-full bg-lime-accent/15 py-1.5 active:bg-lime-accent/30"
              >
                <AppText weight="bold" tabular className="text-[11px] text-lime-accent">
                  +500
                </AppText>
              </Pressable>
            </View>
          </View>
        </Card>
      </View>

      {/* Macros Card */}
      <Card className="mb-6 gap-3.5">
        <View className="flex-row items-center justify-between">
          <AppText weight="bold" className="text-base text-white">
            Macronutrientes
          </AppText>
          <AppText tabular className="text-xs text-text-secondary">
            {kcalPct}% completado
          </AppText>
        </View>
        <ProgressBar
          label="Proteína"
          current={proteinCurrent}
          target={proteinTarget}
          barColor="#38BDF8"
        />
        <ProgressBar
          label="Carbohidratos"
          current={carbsCurrent}
          target={carbsTarget}
          barColor="#FBBF24"
        />
        <ProgressBar
          label="Grasas"
          current={fatCurrent}
          target={fatTarget}
          barColor="#FB7185"
        />
      </Card>

      {/* Meals Section */}
      <SectionHeader
        title="Comidas del día"
        subtitle="Toca para editar o marcar"
        rightSlot={
          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={() => setApplyModalVisible(true)}
              className="flex-row items-center gap-1 rounded-full border border-lime-accent/40 bg-lime-accent/15 px-3 py-1.5 active:bg-lime-accent/25"
            >
              <Sparkles size={13} color="#D2FF57" />
              <AppText weight="semibold" className="text-xs text-lime-accent">
                Plan
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={copyYesterdayMutation.isPending}
              onPress={handleCopyYesterday}
              className="flex-row items-center gap-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 active:bg-surface-elevated"
            >
              {copyYesterdayMutation.isPending ? (
                <ActivityIndicator size="small" color="#D2FF57" />
              ) : (
                <Copy size={13} color="#D2FF57" />
              )}
              <AppText weight="semibold" className="text-xs text-lime-accent">
                Ayer
              </AppText>
            </Pressable>
          </View>
        }
      />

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
              bannerMsg.type === 'success' ? 'text-lime-accent' : 'text-rose-400'
            }`}
          >
            {bannerMsg.text}
          </AppText>
          <Pressable onPress={() => setBannerMsg(null)}>
            <X size={14} color="#8E929B" />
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
                  <AppText weight="bold" className="text-base text-white">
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
                        mealKcal > 0 ? 'text-white' : 'text-text-secondary'
                      }`}
                    >
                      {mealKcal} kcal
                    </AppText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Agregar a ${MEAL_TYPE_LABELS[mealType]}`}
                    onPress={() =>
                      router.push({
                        pathname: '/food/add',
                        params: { mealType, date: selectedDate },
                      })
                    }
                    className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15 active:bg-lime-accent/30"
                  >
                    <Plus size={17} color="#D2FF57" />
                  </Pressable>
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
                        accessibilityState={{ checked: item.is_completed }}
                        onPress={() =>
                          toggleItemMutation.mutate({
                            itemId: item.id,
                            isCompleted: !item.is_completed,
                          })
                        }
                        className={`h-6 w-6 items-center justify-center rounded-full border ${
                          item.is_completed
                            ? 'border-lime-accent bg-lime-accent'
                            : 'border-border-subtle bg-surface'
                        }`}
                      >
                        {item.is_completed ? (
                          <Check size={14} color="#0D0E10" strokeWidth={3} />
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
                              ? 'text-white'
                              : 'text-text-muted line-through'
                          }`}
                        >
                          {item.name_snapshot}
                        </AppText>
                        <AppText tabular className="mt-0.5 text-[11px] text-text-secondary">
                          {Math.round(Number(item.quantity_g))}g · P {item.protein_g}g · C{' '}
                          {item.carbs_g}g · G {item.fat_g}g
                        </AppText>
                      </Pressable>

                      <Pressable onPress={() => openEditModal(item)}>
                        <AppText
                          weight="bold"
                          tabular
                          className={`text-xs ${
                            item.is_completed ? 'text-lime-accent' : 'text-text-muted'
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

      {/* Edit Quantity / Delete Bottom Sheet */}
      <Modal
        visible={Boolean(editingItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingItem(null)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <Pressable
            className="flex-1"
            onPress={() => setEditingItem(null)}
          />
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
            className="rounded-t-[32px] border-t border-border-subtle bg-surface px-5 pt-5"
          >
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-border-subtle" />

            <View className="mb-4 flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <AppText weight="bold" className="text-lg text-white">
                  {editingItem?.name_snapshot}
                </AppText>
                <AppText className="mt-0.5 text-xs text-text-secondary">
                  Editar cantidad registrada
                </AppText>
              </View>
              <Pressable
                onPress={() => setEditingItem(null)}
                className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
              >
                <X size={18} color="#FFFFFF" />
              </Pressable>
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
                  <AppText weight="extrabold" tabular className="text-lg text-lime-accent">
                    {Math.round(editPreview.kcal)}
                  </AppText>
                  <AppText className="text-[11px] text-text-secondary">kcal</AppText>
                </View>
                <View className="items-center">
                  <AppText weight="bold" tabular className="text-lg text-white">
                    {editPreview.protein_g}g
                  </AppText>
                  <AppText className="text-[11px] text-sky-400">Proteína</AppText>
                </View>
                <View className="items-center">
                  <AppText weight="bold" tabular className="text-lg text-white">
                    {editPreview.carbs_g}g
                  </AppText>
                  <AppText className="text-[11px] text-amber-400">Carbs</AppText>
                </View>
                <View className="items-center">
                  <AppText weight="bold" tabular className="text-lg text-white">
                    {editPreview.fat_g}g
                  </AppText>
                  <AppText className="text-[11px] text-rose-400">Grasas</AppText>
                </View>
              </View>
            ) : null}

            {editError ? (
              <AppText className="mt-3 text-xs text-rose-400">{editError}</AppText>
            ) : null}

            <View className="mt-5 gap-2.5">
              <Button
                title="Guardar cantidad"
                onPress={handleSaveEditQty}
                loading={updateQtyMutation.isPending}
              />
              <Pressable
                disabled={deleteItemMutation.isPending}
                onPress={handleDeleteEditingItem}
                className="h-12 flex-row items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 active:bg-rose-500/20"
              >
                <Trash2 size={16} color="#FB7185" />
                <AppText weight="bold" className="text-sm text-rose-400">
                  Eliminar del día
                </AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Apply Diet Plan Bottom Sheet */}
      <Modal
        visible={applyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setApplyModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <Pressable
            className="flex-1"
            onPress={() => setApplyModalVisible(false)}
          />
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '75%' }}
            className="rounded-t-[32px] border-t border-border-subtle bg-surface px-5 pt-5"
          >
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-border-subtle" />
            <View className="mb-4 flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <AppText weight="bold" className="text-lg text-white">
                  Aplicar plan de dieta
                </AppText>
                <AppText className="mt-0.5 text-xs text-text-secondary">
                  Cargará sus comidas pendientes por marcar para {selectedDate}
                </AppText>
              </View>
              <Pressable
                onPress={() => setApplyModalVisible(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
              >
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            {dietPlansQuery.isLoading ? (
              <View className="items-center py-8">
                <ActivityIndicator size="small" color="#D2FF57" />
              </View>
            ) : (dietPlansQuery.data?.length ?? 0) === 0 ? (
              <View className="items-center py-6">
                <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-lime-accent/15">
                  <ClipboardList size={22} color="#D2FF57" />
                </View>
                <AppText weight="bold" className="text-base text-white">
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
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="gap-2.5 pb-4">
                  {dietPlansQuery.data?.map((plan) => (
                    <Pressable
                      key={plan.id}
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
                          className="flex-1 text-sm text-white"
                          numberOfLines={1}
                        >
                          {plan.name}
                        </AppText>
                        {plan.is_active ? (
                          <View className="rounded-full bg-lime-accent px-2.5 py-0.5">
                            <AppText weight="bold" className="text-[10px] text-obsidian">
                              Activo
                            </AppText>
                          </View>
                        ) : null}
                      </View>
                      <AppText tabular className="mt-1 text-xs text-text-secondary">
                        {Math.round(plan.totals.kcal)} kcal · P {plan.totals.protein_g}g · C{' '}
                        {plan.totals.carbs_g}g · G {plan.totals.fat_g}g ·{' '}
                        {plan.totals.itemCount}{' '}
                        {plan.totals.itemCount === 1 ? 'elemento' : 'elementos'}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
