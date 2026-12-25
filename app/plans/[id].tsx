import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Camera,
  Check,
  ClipboardList,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import { SectionHeader } from '@/src/components/SectionHeader';
import { useFoods } from '@/src/features/diet/hooks';
import { scaleFoodMacros, toLocalISODate } from '@/src/features/diet/nutrition';
import type { CustomMealWithDetails } from '@/src/features/diet/plansApi';
import {
  useAddDietPlanItem,
  useApplyDietPlan,
  useCustomMeals,
  useDeleteDietPlan,
  useDeleteDietPlanItem,
  useDietPlan,
  useUpdateDietPlan,
} from '@/src/features/diet/plansHooks';
import { scaleCustomMealTotals } from '@/src/features/diet/plansMath';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from '@/src/features/diet/types';
import { hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { Food, MealType } from '@/src/types/database';

type PickerSource = 'foods' | 'meals';

export default function DietPlanDetailScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const planId = typeof params.id === 'string' ? params.id : '';
  const todayISO = toLocalISODate();

  const planQuery = useDietPlan(planId);
  const updatePlanMutation = useUpdateDietPlan(planId);
  const deletePlanMutation = useDeleteDietPlan();
  const addPlanItemMutation = useAddDietPlanItem(planId);
  const deletePlanItemMutation = useDeleteDietPlanItem(planId);
  const applyPlanMutation = useApplyDietPlan(todayISO);

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftDescription, setDraftDescription] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);

  // Add item modal state
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMealType, setPickerMealType] = useState<MealType>('breakfast');
  const [pickerSource, setPickerSource] = useState<PickerSource>('foods');
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<CustomMealWithDetails | null>(null);
  const [amountInput, setAmountInput] = useState('100');
  const [pickerError, setPickerError] = useState<string | null>(null);

  const foodsQuery = useFoods(foodSearch);
  const customMealsQuery = useCustomMeals();

  const plan = planQuery.data;
  const name = draftName ?? plan?.name ?? '';
  const description = draftDescription ?? plan?.description ?? '';

  const parsedAmount = Number(amountInput.replace(',', '.')) || 0;

  const pickerPreview = useMemo(() => {
    if (selectedFood) return scaleFoodMacros(selectedFood, parsedAmount);
    if (selectedMeal) return scaleCustomMealTotals(selectedMeal.totals, parsedAmount);
    return null;
  }, [selectedFood, selectedMeal, parsedAmount]);

  const openPicker = (mealType: MealType) => {
    setPickerMealType(mealType);
    setPickerSource('foods');
    setFoodSearch('');
    setSelectedFood(null);
    setSelectedMeal(null);
    setAmountInput('100');
    setPickerError(null);
    setPickerVisible(true);
  };

  const handleSaveDetails = async () => {
    setFeedback(null);
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('El nombre del plan es obligatorio.');
      return;
    }

    try {
      await updatePlanMutation.mutateAsync({
        name,
        description: description.trim() || null,
      });
      setDraftName(null);
      setDraftDescription(null);
      hapticSuccess();
      setFeedback('Plan guardado.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const handleToggleActive = async () => {
    if (!planQuery.data) return;
    setFeedback(null);
    setErrorMsg(null);
    try {
      await updatePlanMutation.mutateAsync({
        is_active: !planQuery.data.is_active,
      });
      hapticSelection();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo actualizar.');
    }
  };

  const handleApplyToday = async () => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      const count = await applyPlanMutation.mutateAsync(planId);
      hapticSuccess();
      setFeedback(
        `Aplicado a Hoy (${count} elementos agregados como pendientes por marcar).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo aplicar.');
    }
  };

  const handleDeletePlan = async () => {
    try {
      await deletePlanMutation.mutateAsync(planId);
      setConfirmDeleteVisible(false);
      router.back();
    } catch (err) {
      setConfirmDeleteVisible(false);
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo eliminar.');
    }
  };

  const handleConfirmAddItem = async () => {
    setPickerError(null);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setPickerError('Ingresa una cantidad mayor a 0.');
      return;
    }

    try {
      if (selectedFood) {
        await addPlanItemMutation.mutateAsync({
          meal_type: pickerMealType,
          food_id: selectedFood.id,
          quantity_g: parsedAmount,
        });
      } else if (selectedMeal) {
        await addPlanItemMutation.mutateAsync({
          meal_type: pickerMealType,
          custom_meal_id: selectedMeal.id,
          quantity_g: parsedAmount,
        });
      }
      hapticSuccess();
      setPickerVisible(false);
    } catch (err) {
      setPickerError(
        err instanceof Error ? err.message : 'No se pudo agregar al plan.'
      );
    }
  };

  return (
    <Screen keyboardAvoiding animateEntrance contentClassName="pb-12">
      <View className="mb-5 flex-row items-center justify-between">
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </ScalePressable>
        <AppText weight="bold" className="text-lg text-text-primary">
          Editar plan de dieta
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar plan"
          hitSlop={6}
          disabled={deletePlanMutation.isPending}
          onPress={() => setConfirmDeleteVisible(true)}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-rose-500/15"
        >
          <Trash2 size={18} color={colors.danger} />
        </Pressable>
      </View>

      {planQuery.isLoading ? (
        <View className="items-center py-12">
          <ActivityIndicator size="small" color={colors.accentFg} />
        </View>
      ) : planQuery.isError ? (
        <Card className="items-center gap-3 py-8">
          <AppText weight="bold" className="text-base text-text-primary">
            No pudimos cargar este plan
          </AppText>
          <AppText className="text-center text-xs text-rose-600 dark:text-rose-400">
            Revisa tu conexión e intenta de nuevo.
          </AppText>
          <Button
            className="w-full"
            variant="secondary"
            title="Reintentar"
            onPress={() => planQuery.refetch()}
          />
        </Card>
      ) : !plan ? (
        <Card className="items-center py-8">
          <AppText weight="bold" className="text-base text-text-primary">
            Plan no encontrado
          </AppText>
        </Card>
      ) : (
        <>
          {/* Totals Bento Card */}
          <Card variant="accent" className="mb-5">
            <View className="flex-row items-center justify-between">
              <AppText weight="semibold" className="text-xs text-accent-fg">
                Totales diarios del plan
              </AppText>
              <Pressable
                onPress={handleToggleActive}
                className={`flex-row items-center gap-1 rounded-full px-3 py-1 ${
                  plan.is_active
                    ? 'bg-lime-accent'
                    : 'border border-border-subtle bg-surface'
                }`}
              >
                {plan.is_active ? <Check size={12} color={colors.onAccent} strokeWidth={3} /> : null}
                <AppText
                  weight="bold"
                  className={`text-[11px] ${
                    plan.is_active ? 'text-on-accent' : 'text-text-secondary'
                  }`}
                >
                  {plan.is_active ? 'Activo' : 'Marcar activo'}
                </AppText>
              </Pressable>
            </View>

            <View className="mt-3 flex-row justify-between">
              <View>
                <AppText weight="extrabold" tabular className="text-2xl text-text-primary">
                  {Math.round(plan.totals.kcal)}
                </AppText>
                <AppText className="text-[11px] text-text-secondary">kcal</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-sky-600 dark:text-sky-400">
                  {plan.totals.protein_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Proteína</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-amber-600 dark:text-amber-400">
                  {plan.totals.carbs_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Carbs</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-rose-600 dark:text-rose-400">
                  {plan.totals.fat_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Grasas</AppText>
              </View>
            </View>
          </Card>

          {/* Details & Apply Card */}
          <Card className="mb-6 gap-3.5">
            <Input
              label="Nombre del plan"
              value={name}
              onChangeText={setDraftName}
              placeholder="Ej. Volumen limpio 2800 kcal"
            />
            <Input
              label="Descripción (opcional)"
              value={description}
              onChangeText={setDraftDescription}
              placeholder="Notas rápidas"
            />
            {errorMsg ? (
              <AppText className="text-xs text-rose-600 dark:text-rose-400">
                {errorMsg}
              </AppText>
            ) : null}
            {feedback ? (
              <AppText className="text-xs text-accent-fg">{feedback}</AppText>
            ) : null}

            <View className="flex-row gap-2.5">
              <Button
                className="flex-1"
                variant="secondary"
                title="Guardar"
                onPress={handleSaveDetails}
                loading={updatePlanMutation.isPending}
              />
              <Pressable
                disabled={applyPlanMutation.isPending || plan.items.length === 0}
                onPress={handleApplyToday}
                className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-4 ${
                  plan.items.length === 0
                    ? 'bg-surface-elevated opacity-45'
                    : 'bg-lime-accent active:bg-lime-pressed'
                }`}
              >
                <ClipboardList
                  size={16}
                  color={plan.items.length === 0 ? colors.textSecondary : colors.onAccent}
                />
                <AppText
                  weight="bold"
                  className={`text-sm ${
                    plan.items.length === 0 ? 'text-text-secondary' : 'text-on-accent'
                  }`}
                >
                  Aplicar a hoy
                </AppText>
              </Pressable>
            </View>
          </Card>

          <SectionHeader
            title="Comidas del plan"
            subtitle="Agrega alimentos o platos frecuentes a cada horario"
            rightSlot={
              <ScalePressable
                onPress={() =>
                  router.push({
                    pathname: '/food/scan',
                    params: {
                      date: todayISO,
                      initialMode: 'plan',
                      planId,
                    },
                  })
                }
                className="flex-row items-center gap-1.5 rounded-full border border-lime-accent/40 bg-surface px-3 py-1.5 active:bg-surface-elevated"
              >
                <Camera size={14} color={colors.accentFg} />
                <AppText weight="semibold" className="text-xs text-accent-fg">
                  Escanear IA
                </AppText>
              </ScalePressable>
            }
          />

          <View className="gap-3">
            {MEAL_TYPE_ORDER.map((mealType) => {
              const items = plan.items.filter((it) => it.meal_type === mealType);
              const mealKcal = Math.round(plan.totals.byMealKcal[mealType] ?? 0);

              return (
                <Card key={mealType} className="gap-3">
                  <View className="flex-row items-center justify-between">
                    <View>
                      <AppText weight="bold" className="text-base text-text-primary">
                        {MEAL_TYPE_LABELS[mealType]}
                      </AppText>
                      <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                        {items.length === 0
                          ? 'Sin elementos asignados'
                          : `${items.length} ${items.length === 1 ? 'elemento' : 'elementos'}`}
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
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Agregar a ${MEAL_TYPE_LABELS[mealType]}`}
                        hitSlop={8}
                        onPress={() => openPicker(mealType)}
                        className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15 active:bg-lime-accent/30"
                      >
                        <Plus size={17} color={colors.accentFg} />
                      </Pressable>
                    </View>
                  </View>

                  {items.length > 0 ? (
                    <View className="gap-2 border-t border-border-subtle pt-3">
                      {items.map((item) => {
                        const title =
                          item.food?.name ?? item.custom_meal?.name ?? 'Elemento';
                        const macros = item.food
                          ? scaleFoodMacros(item.food, item.quantity_g)
                          : item.custom_meal
                            ? scaleCustomMealTotals(
                                item.custom_meal.totals,
                                item.quantity_g
                              )
                            : null;
                        const qtyLabel = item.food
                          ? `${Math.round(item.quantity_g)}g`
                          : `${item.quantity_g}x plato`;

                        return (
                          <View
                            key={item.id}
                            className="flex-row items-center justify-between gap-2.5 rounded-2xl bg-surface-elevated px-3 py-2.5"
                          >
                            <View className="flex-1">
                              <AppText
                                weight="semibold"
                                numberOfLines={1}
                                className="text-sm text-text-primary"
                              >
                                {title}
                              </AppText>
                              <View className="mt-0.5 flex-row flex-wrap gap-x-2">
                                <AppText tabular className="text-[11px] text-text-secondary">
                                  {qtyLabel}
                                </AppText>
                                {macros ? (
                                  <>
                                    <AppText weight="semibold" tabular className="text-[11px] text-text-primary">
                                      {Math.round(macros.kcal)} kcal
                                    </AppText>
                                    <AppText tabular className="text-[11px] text-text-secondary">
                                      P {macros.protein_g}g
                                    </AppText>
                                  </>
                                ) : null}
                              </View>
                            </View>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Quitar ${title}`}
                              hitSlop={10}
                              disabled={deletePlanItemMutation.isPending}
                              onPress={() => deletePlanItemMutation.mutate(item.id)}
                              className="h-9 w-9 items-center justify-center rounded-full active:bg-rose-500/15"
                            >
                              <Trash2 size={15} color={colors.danger} />
                            </Pressable>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        </>
      )}

      {/* Add Food / Custom Meal Modal */}
      <BentoModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        contentStyle={{ maxHeight: '85%' }}
      >
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-lg text-text-primary">
              {selectedFood?.name ??
                selectedMeal?.name ??
                `Agregar a ${MEAL_TYPE_LABELS[pickerMealType].split(' / ')[0]}`}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Alimentos del catálogo o platos frecuentes
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector"
            hitSlop={8}
            onPress={() => setPickerVisible(false)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        {!selectedFood && !selectedMeal ? (
          <>
            <View className="mb-3 flex-row gap-2">
              {(
                [
                  { key: 'foods', label: 'Alimentos' },
                  { key: 'meals', label: 'Platos frecuentes' },
                ] as const
              ).map((tab) => {
                const active = pickerSource === tab.key;
                return (
                  <ScalePressable
                    key={tab.key}
                    containerClassName="flex-1"
                    haptic="selection"
                    onPress={() => setPickerSource(tab.key)}
                    className={`items-center rounded-full border py-2 ${
                      active
                        ? 'border-lime-accent bg-lime-accent'
                        : 'border-border-subtle bg-surface-elevated'
                    }`}
                  >
                    <AppText
                      weight="bold"
                      className={`text-xs ${
                        active ? 'text-on-accent' : 'text-text-secondary'
                      }`}
                    >
                      {tab.label}
                    </AppText>
                  </ScalePressable>
                );
              })}
            </View>

            {pickerSource === 'foods' ? (
              <>
                <Input
                  label="Buscar alimento"
                  accessibilityLabel="Buscar alimento para el plan"
                  placeholder="Nombre del alimento..."
                  value={foodSearch}
                  onChangeText={setFoodSearch}
                  containerClassName="mb-3"
                />
                {foodsQuery.isLoading ? (
                  <View className="items-center py-6">
                    <ActivityIndicator size="small" color={colors.accentFg} />
                  </View>
                ) : (
                  <FlatList
                    data={foodsQuery.data ?? []}
                    keyExtractor={(food) => food.id}
                    className="max-h-80"
                    showsVerticalScrollIndicator={false}
                    contentContainerClassName="gap-2 pb-4"
                    renderItem={({ item: food }) => (
                      <Pressable
                        onPress={() => {
                          hapticSelection();
                          setSelectedFood(food);
                          setAmountInput(
                            String(Math.round(food.serving_size_g || 100))
                          );
                        }}
                        className="rounded-2xl border border-border-subtle bg-surface-elevated p-3.5 active:bg-border-subtle"
                      >
                        <AppText weight="semibold" className="text-sm text-text-primary">
                          {food.name}
                        </AppText>
                        <View className="mt-0.5 flex-row flex-wrap gap-x-2">
                          <AppText tabular className="text-xs text-text-secondary">
                            {food.serving_label}
                          </AppText>
                          <AppText weight="semibold" tabular className="text-xs text-text-primary">
                            {Math.round(food.kcal)} kcal
                          </AppText>
                          <AppText tabular className="text-xs text-text-secondary">
                            P {food.protein_g}g
                          </AppText>
                        </View>
                      </Pressable>
                    )}
                  />
                )}
              </>
            ) : customMealsQuery.isLoading ? (
              <View className="items-center py-6">
                <ActivityIndicator size="small" color={colors.accentFg} />
              </View>
            ) : (customMealsQuery.data?.filter((m) => m.items.length > 0).length ?? 0) ===
              0 ? (
              <AppText className="py-6 text-center text-xs text-text-secondary">
                Aún no tienes platos frecuentes con ingredientes.
              </AppText>
            ) : (
              <FlatList
                data={customMealsQuery.data?.filter((m) => m.items.length > 0) ?? []}
                keyExtractor={(meal) => meal.id}
                className="max-h-80"
                showsVerticalScrollIndicator={false}
                contentContainerClassName="gap-2 pb-4"
                renderItem={({ item: meal }) => (
                  <Pressable
                    onPress={() => {
                      hapticSelection();
                      setSelectedMeal(meal);
                      setAmountInput('1');
                    }}
                    className="rounded-2xl border border-border-subtle bg-surface-elevated p-3.5 active:bg-border-subtle"
                  >
                    <AppText weight="semibold" className="text-sm text-text-primary">
                      {meal.name}
                    </AppText>
                    <View className="mt-0.5 flex-row flex-wrap gap-x-2">
                      <AppText tabular className="text-xs text-text-secondary">
                        1x
                      </AppText>
                      <AppText weight="semibold" tabular className="text-xs text-text-primary">
                        {Math.round(meal.totals.kcal)} kcal
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        P {meal.totals.protein_g}g
                      </AppText>
                    </View>
                  </Pressable>
                )}
              />
            )}
          </>
        ) : (
          <View className="gap-3">
            <Input
              label={selectedFood ? 'Cantidad (g)' : 'Porciones'}
              keyboardType="decimal-pad"
              tabular
              value={amountInput}
              onChangeText={setAmountInput}
            />

            {selectedMeal ? (
              <View className="flex-row gap-2">
                {['0.5', '1', '1.5', '2'].map((preset) => {
                  const active = amountInput.replace(',', '.') === preset;
                  return (
                    <ScalePressable
                      key={preset}
                      haptic="selection"
                      onPress={() => setAmountInput(preset)}
                      className={`rounded-full border px-3.5 py-1.5 ${
                        active
                          ? 'border-lime-accent bg-lime-accent/15'
                          : 'border-border-subtle bg-surface-elevated'
                      }`}
                    >
                      <AppText
                        weight="semibold"
                        tabular
                        className={`text-xs ${
                          active ? 'text-accent-fg' : 'text-text-secondary'
                        }`}
                      >
                        {preset}x
                      </AppText>
                    </ScalePressable>
                  );
                })}
              </View>
            ) : null}

            {pickerPreview ? (
              <View className="flex-row justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-4">
                <View className="items-center">
                  <AppText weight="extrabold" tabular className="text-lg text-accent-fg">
                    {Math.round(pickerPreview.kcal)}
                  </AppText>
                  <AppText className="text-[11px] text-text-secondary">kcal</AppText>
                </View>
                <View className="items-center">
                  <AppText weight="bold" tabular className="text-lg text-text-primary">
                    {pickerPreview.protein_g}g
                  </AppText>
                  <AppText className="text-[11px] text-sky-600 dark:text-sky-400">Proteína</AppText>
                </View>
                <View className="items-center">
                  <AppText weight="bold" tabular className="text-lg text-text-primary">
                    {pickerPreview.carbs_g}g
                  </AppText>
                  <AppText className="text-[11px] text-amber-600 dark:text-amber-400">Carbs</AppText>
                </View>
                <View className="items-center">
                  <AppText weight="bold" tabular className="text-lg text-text-primary">
                    {pickerPreview.fat_g}g
                  </AppText>
                  <AppText className="text-[11px] text-rose-600 dark:text-rose-400">Grasas</AppText>
                </View>
              </View>
            ) : null}

            {pickerError ? (
              <AppText className="text-xs text-rose-600 dark:text-rose-400">
                {pickerError}
              </AppText>
            ) : null}

            <View className="flex-row gap-2.5 pt-2">
              <Button
                className="flex-1"
                variant="secondary"
                title="Cambiar"
                onPress={() => {
                  setSelectedFood(null);
                  setSelectedMeal(null);
                }}
              />
              <Button
                className="flex-1"
                title="Agregar al plan"
                onPress={handleConfirmAddItem}
                loading={addPlanItemMutation.isPending}
              />
            </View>
          </View>
        )}
      </BentoModal>

      {/* Confirm Delete Diet Plan Modal */}
      <BentoModal
        visible={confirmDeleteVisible}
        onClose={() => setConfirmDeleteVisible(false)}
      >
        <AppText weight="bold" className="text-lg text-text-primary">
          ¿Eliminar este plan de dieta?
        </AppText>
        <AppText className="mt-1.5 text-sm leading-5 text-text-secondary">
          Se borrará &ldquo;{plan?.name}&rdquo; y sus comidas configuradas. Tus
          registros diarios ya guardados no se verán afectados.
        </AppText>
        <View className="mt-5 flex-row gap-2.5">
          <Button
            className="flex-1"
            variant="secondary"
            title="Cancelar"
            onPress={() => setConfirmDeleteVisible(false)}
          />
          <Button
            className="flex-1"
            variant="danger"
            title="Eliminar"
            loading={deletePlanMutation.isPending}
            onPress={handleDeletePlan}
          />
        </View>
      </BentoModal>
    </Screen>
  );
}
