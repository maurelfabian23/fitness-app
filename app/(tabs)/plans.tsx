import { useRouter } from 'expo-router';
import {
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  Plus,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { BentoReveal, ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import { toLocalISODate } from '@/src/features/diet/nutrition';
import type { CustomMealWithDetails } from '@/src/features/diet/plansApi';
import {
  useApplyDietPlan,
  useCreateCustomMeal,
  useCreateDietPlan,
  useCustomMeals,
  useDietPlans,
  useLogCustomMeal,
  useUpdateDietPlan,
} from '@/src/features/diet/plansHooks';
import { scaleCustomMealTotals } from '@/src/features/diet/plansMath';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from '@/src/features/diet/types';
import { hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { MealType } from '@/src/types/database';

type PlansTab = 'plans' | 'meals';

export default function PlansScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const todayISO = toLocalISODate();

  const [activeTab, setActiveTab] = useState<PlansTab>('plans');
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Create modal state
  const [createVisible, setCreateVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [setAsActive, setSetAsActive] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);

  // Quick-log custom meal modal state
  const [loggingMeal, setLoggingMeal] = useState<CustomMealWithDetails | null>(null);
  const [logMealType, setLogMealType] = useState<MealType>('lunch');
  const [servingsInput, setServingsInput] = useState('1');
  const [logError, setLogError] = useState<string | null>(null);

  const plansQuery = useDietPlans();
  const mealsQuery = useCustomMeals();
  const createPlanMutation = useCreateDietPlan();
  const createMealMutation = useCreateCustomMeal();
  const updatePlanMutation = useUpdateDietPlan();
  const applyPlanMutation = useApplyDietPlan(todayISO);
  const logCustomMealMutation = useLogCustomMeal(todayISO);

  const openCreateModal = () => {
    setNewName('');
    setNewDesc('');
    setSetAsActive((plansQuery.data?.length ?? 0) === 0);
    setCreateError(null);
    setCreateVisible(true);
  };

  const handleCreate = async () => {
    setCreateError(null);
    if (!newName.trim()) {
      setCreateError(
        activeTab === 'plans'
          ? 'Ingresa un nombre para el plan.'
          : 'Ingresa un nombre para el plato.'
      );
      return;
    }

    try {
      if (activeTab === 'plans') {
        const created = await createPlanMutation.mutateAsync({
          name: newName,
          description: newDesc.trim() || null,
          is_active: setAsActive,
        });
        hapticSuccess();
        setCreateVisible(false);
        router.push({ pathname: '/plans/[id]', params: { id: created.id } });
      } else {
        const created = await createMealMutation.mutateAsync({
          name: newName,
          description: newDesc.trim() || null,
        });
        hapticSuccess();
        setCreateVisible(false);
        router.push({ pathname: '/meals/[id]', params: { id: created.id } });
      }
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'No pudimos completar la creación.'
      );
    }
  };

  const handleApplyPlan = async (planId: string, planName: string) => {
    setBanner(null);
    try {
      const count = await applyPlanMutation.mutateAsync(planId);
      hapticSuccess();
      setBanner({
        type: 'success',
        text: `Plan "${planName}" aplicado a Hoy (${count} elementos pendientes por marcar).`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo aplicar el plan.',
      });
    }
  };

  const handleToggleActive = async (planId: string, currentlyActive: boolean) => {
    setBanner(null);
    try {
      await updatePlanMutation.mutateAsync({
        id: planId,
        is_active: !currentlyActive,
      });
      hapticSelection();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo actualizar el plan.',
      });
    }
  };

  const parsedServings = Number(servingsInput.replace(',', '.')) || 0;
  const scaledMealPreview = useMemo(() => {
    if (!loggingMeal) return null;
    return scaleCustomMealTotals(loggingMeal.totals, parsedServings);
  }, [loggingMeal, parsedServings]);

  const handleConfirmLogMeal = async () => {
    if (!loggingMeal) return;
    setLogError(null);
    if (!Number.isFinite(parsedServings) || parsedServings <= 0) {
      setLogError('Ingresa una porción mayor a 0.');
      return;
    }

    try {
      await logCustomMealMutation.mutateAsync({
        mealType: logMealType,
        meal: loggingMeal,
        servings: parsedServings,
      });
      const loggedName = loggingMeal.name;
      hapticSuccess();
      setLoggingMeal(null);
      setBanner({
        type: 'success',
        text: `"${loggedName}" registrado en Hoy.`,
      });
    } catch (err) {
      setLogError(
        err instanceof Error ? err.message : 'No pudimos registrar el plato.'
      );
    }
  };

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={plansQuery.isRefetching || mealsQuery.isRefetching}
          onRefresh={() => {
            plansQuery.refetch();
            mealsQuery.refetch();
          }}
          tintColor={colors.accentFg}
          colors={[colors.accentFg]}
        />
      }
    >
      {/* Header */}
      <BentoReveal index={0}>
        <View className="mb-5 flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <AppText weight="extrabold" className="text-3xl text-text-primary">
              Planes y Platos
            </AppText>
            <AppText className="mt-1 text-sm text-text-secondary">
              Plantillas de dieta y comidas frecuentes
            </AppText>
          </View>

          <View className="flex-row items-center gap-2">
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Escanear con IA"
              onPress={() =>
                router.push({
                  pathname: '/food/scan',
                  params: {
                    date: todayISO,
                    initialMode: activeTab === 'plans' ? 'plan' : 'meal',
                  },
                })
              }
              className="h-11 w-11 items-center justify-center rounded-full border border-lime-accent/40 bg-surface active:bg-surface-elevated"
            >
              <Camera size={18} color={colors.accentFg} />
            </ScalePressable>

            <ScalePressable
              accessibilityRole="button"
              onPress={openCreateModal}
              className="h-11 flex-row items-center gap-1.5 rounded-full bg-lime-accent px-4 active:bg-lime-pressed"
            >
              <Plus size={18} color={colors.onAccent} strokeWidth={2.5} />
              <AppText weight="bold" className="text-xs text-on-accent">
                {activeTab === 'plans' ? 'Nuevo plan' : 'Nuevo plato'}
              </AppText>
            </ScalePressable>
          </View>
        </View>
      </BentoReveal>

      {/* Pill Segmented Control */}
      <BentoReveal index={1}>
        <View className="mb-5 flex-row gap-2.5">
          {(
            [
              { key: 'plans', label: 'Planes de Dieta' },
              { key: 'meals', label: 'Platos Frecuentes' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <ScalePressable
                key={tab.key}
                containerClassName="flex-1"
                haptic="selection"
                onPress={() => {
                  setBanner(null);
                  setActiveTab(tab.key);
                }}
                className={`items-center rounded-full border py-3 ${
                  active
                    ? 'border-lime-accent bg-lime-accent'
                    : 'border-border-subtle bg-surface'
                }`}
              >
                <AppText
                  weight="bold"
                  className={`text-sm ${active ? 'text-on-accent' : 'text-text-secondary'}`}
                >
                  {tab.label}
                </AppText>
              </ScalePressable>
            );
          })}
        </View>
      </BentoReveal>

      {banner ? (
        <View
          className={`mb-4 flex-row items-center justify-between rounded-2xl border px-3.5 py-2.5 ${
            banner.type === 'success'
              ? 'border-lime-accent/30 bg-lime-accent/10'
              : 'border-rose-500/30 bg-rose-500/10'
          }`}
        >
          <AppText
            className={`flex-1 pr-2 text-xs ${
              banner.type === 'success'
                ? 'text-accent-fg'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {banner.text}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar aviso"
            hitSlop={12}
            onPress={() => setBanner(null)}
          >
            <X size={14} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      {/* Tab 1: Diet Plans */}
      {activeTab === 'plans' ? (
        plansQuery.isLoading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="small" color={colors.accentFg} />
            <AppText className="mt-2 text-xs text-text-secondary">
              Cargando tus planes...
            </AppText>
          </View>
        ) : plansQuery.isError ? (
          <Card className="items-center gap-3 py-8">
            <AppText weight="bold" className="text-center text-base text-text-primary">
              No pudimos cargar tus planes
            </AppText>
            <AppText className="text-center text-xs text-rose-600 dark:text-rose-400">
              Revisa tu conexión e intenta de nuevo.
            </AppText>
            <Button
              className="mt-1 w-full"
              variant="secondary"
              title="Reintentar"
              onPress={() => plansQuery.refetch()}
            />
          </Card>
        ) : (plansQuery.data?.length ?? 0) === 0 ? (
          <Card className="items-center py-10">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-lime-accent/15">
              <ClipboardList size={26} color={colors.accentFg} />
            </View>
            <AppText weight="bold" className="text-center text-lg text-text-primary">
              Aún no tienes planes de dieta
            </AppText>
            <AppText className="mt-2 px-4 text-center text-xs leading-5 text-text-secondary">
              Crea una plantilla con tus comidas del día y aplícala a Hoy con un solo
              toque para ir marcando cada comida cumplida.
            </AppText>
            <Button
              className="mt-5 w-full"
              title="Crear mi primer plan"
              onPress={openCreateModal}
            />
          </Card>
        ) : (
          <View className="gap-3">
            {plansQuery.data?.map((plan, idx) => (
              <BentoReveal key={plan.id} index={2 + idx}>
              <Card
                variant={plan.is_active ? 'accent' : 'default'}
                className="gap-3"
              >
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/plans/[id]', params: { id: plan.id } })
                  }
                  className="flex-row items-start justify-between gap-3"
                >
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <AppText
                        weight="bold"
                        className="flex-shrink text-base text-text-primary"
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
                    {plan.description ? (
                      <AppText
                        className="mt-0.5 text-xs text-text-secondary"
                        numberOfLines={2}
                      >
                        {plan.description}
                      </AppText>
                    ) : null}
                    <View className="mt-2 flex-row flex-wrap gap-x-2.5">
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
                  </View>

                  <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated">
                    <ChevronRight size={17} color={colors.textPrimary} />
                  </View>
                </Pressable>

                <View className="flex-row gap-2 border-t border-border-subtle pt-3">
                  <Pressable
                    disabled={applyPlanMutation.isPending || plan.items.length === 0}
                    onPress={() => handleApplyPlan(plan.id, plan.name)}
                    className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-full py-2.5 ${
                      plan.items.length === 0
                        ? 'bg-surface-elevated opacity-45'
                        : 'bg-lime-accent active:bg-lime-pressed'
                    }`}
                  >
                    <ClipboardList
                      size={14}
                      color={plan.items.length === 0 ? colors.textSecondary : colors.onAccent}
                    />
                    <AppText
                      weight="bold"
                      className={`text-xs ${
                        plan.items.length === 0 ? 'text-text-secondary' : 'text-on-accent'
                      }`}
                    >
                      Aplicar a hoy
                    </AppText>
                  </Pressable>

                  <Pressable
                    disabled={updatePlanMutation.isPending}
                    onPress={() => handleToggleActive(plan.id, plan.is_active)}
                    className="flex-row items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface-elevated px-4 py-2.5 active:bg-border-subtle"
                  >
                    {plan.is_active ? (
                      <Check size={14} color={colors.accentFg} />
                    ) : null}
                    <AppText weight="semibold" className="text-xs text-text-primary">
                      {plan.is_active ? 'Desactivar' : 'Marcar activo'}
                    </AppText>
                  </Pressable>
                </View>
              </Card>
              </BentoReveal>
            ))}
          </View>
        )
      ) : null}

      {/* Tab 2: Custom Meals */}
      {activeTab === 'meals' ? (
        mealsQuery.isLoading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="small" color={colors.accentFg} />
            <AppText className="mt-2 text-xs text-text-secondary">
              Cargando tus platos frecuentes...
            </AppText>
          </View>
        ) : mealsQuery.isError ? (
          <Card className="items-center gap-3 py-8">
            <AppText weight="bold" className="text-center text-base text-text-primary">
              No pudimos cargar tus platos frecuentes
            </AppText>
            <AppText className="text-center text-xs text-rose-600 dark:text-rose-400">
              Revisa tu conexión e intenta de nuevo.
            </AppText>
            <Button
              className="mt-1 w-full"
              variant="secondary"
              title="Reintentar"
              onPress={() => mealsQuery.refetch()}
            />
          </Card>
        ) : (mealsQuery.data?.length ?? 0) === 0 ? (
          <Card className="items-center py-10">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-lime-accent/15">
              <Utensils size={26} color={colors.accentFg} />
            </View>
            <AppText weight="bold" className="text-center text-lg text-text-primary">
              Aún no tienes platos frecuentes
            </AppText>
            <AppText className="mt-2 px-4 text-center text-xs leading-5 text-text-secondary">
              Agrupa combinaciones que comes seguido (ej. &ldquo;Avena con whey y
              banano&rdquo;) para sumarlas en segundos a tu día o a un plan.
            </AppText>
            <Button
              className="mt-5 w-full"
              title="Crear mi primer plato"
              onPress={openCreateModal}
            />
          </Card>
        ) : (
          <View className="gap-3">
            {mealsQuery.data?.map((meal, idx) => (
              <BentoReveal key={meal.id} index={2 + idx}>
              <Card className="gap-3">
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/meals/[id]', params: { id: meal.id } })
                  }
                  className="flex-row items-start justify-between gap-3"
                >
                  <View className="flex-1">
                    <AppText weight="bold" className="text-base text-text-primary">
                      {meal.name}
                    </AppText>
                    {meal.description ? (
                      <AppText
                        className="mt-0.5 text-xs text-text-secondary"
                        numberOfLines={2}
                      >
                        {meal.description}
                      </AppText>
                    ) : null}
                    <View className="mt-2 flex-row flex-wrap gap-x-2.5">
                      <AppText weight="semibold" tabular className="text-xs text-text-primary">
                        {Math.round(meal.totals.kcal)} kcal
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        P {meal.totals.protein_g}g
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        C {meal.totals.carbs_g}g
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        G {meal.totals.fat_g}g
                      </AppText>
                      <AppText tabular className="text-xs text-text-muted">
                        {meal.items.length}{' '}
                        {meal.items.length === 1 ? 'ingrediente' : 'ingredientes'}
                      </AppText>
                    </View>
                  </View>
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated">
                    <ChevronRight size={17} color={colors.textPrimary} />
                  </View>
                </Pressable>

                <View className="flex-row gap-2 border-t border-border-subtle pt-3">
                  <Pressable
                    disabled={meal.items.length === 0}
                    onPress={() => {
                      setLogError(null);
                      setServingsInput('1');
                      setLoggingMeal(meal);
                    }}
                    className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-full py-2.5 ${
                      meal.items.length === 0
                        ? 'bg-surface-elevated opacity-45'
                        : 'bg-lime-accent active:bg-lime-pressed'
                    }`}
                  >
                    <Plus
                      size={15}
                      color={meal.items.length === 0 ? colors.textSecondary : colors.onAccent}
                    />
                    <AppText
                      weight="bold"
                      className={`text-xs ${
                        meal.items.length === 0 ? 'text-text-secondary' : 'text-on-accent'
                      }`}
                    >
                      Registrar hoy
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/meals/[id]', params: { id: meal.id } })
                    }
                    className="items-center justify-center rounded-full border border-border-subtle bg-surface-elevated px-4 py-2.5 active:bg-border-subtle"
                  >
                    <AppText weight="semibold" className="text-xs text-text-primary">
                      Editar ingredientes
                    </AppText>
                  </Pressable>
                </View>
              </Card>
              </BentoReveal>
            ))}
          </View>
        )
      ) : null}

      {/* Create Plan / Meal Modal */}
      <BentoModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
      >
        <View className="mb-4 flex-row items-center justify-between">
          <AppText weight="bold" className="text-xl text-text-primary">
            {activeTab === 'plans'
              ? 'Nuevo plan de dieta'
              : 'Nuevo plato frecuente'}
          </AppText>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            hitSlop={8}
            onPress={() => setCreateVisible(false)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        <View className="gap-3.5">
          <Input
            label="Nombre"
            placeholder={
              activeTab === 'plans'
                ? 'Ej. Definición - Día de entreno'
                : 'Ej. Avena proteica con banano'
            }
            value={newName}
            onChangeText={setNewName}
          />
          <Input
            label="Descripción (opcional)"
            placeholder="Notas breves o momento ideal"
            value={newDesc}
            onChangeText={setNewDesc}
          />

          {activeTab === 'plans' ? (
            <Pressable
              onPress={() => {
                hapticSelection();
                setSetAsActive((prev) => !prev);
              }}
              className="flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface-elevated px-4 py-3"
            >
              <AppText weight="medium" className="text-sm text-text-primary">
                Marcar como plan activo
              </AppText>
              <View
                className={`h-6 w-6 items-center justify-center rounded-full border ${
                  setAsActive
                    ? 'border-lime-accent bg-lime-accent'
                    : 'border-border-subtle bg-surface'
                }`}
              >
                {setAsActive ? (
                  <Check size={14} color={colors.onAccent} strokeWidth={3} />
                ) : null}
              </View>
            </Pressable>
          ) : null}

          {createError ? (
            <AppText className="text-xs text-rose-600 dark:text-rose-400">
              {createError}
            </AppText>
          ) : null}

          <Button
            title="Crear y agregar alimentos"
            onPress={handleCreate}
            loading={createPlanMutation.isPending || createMealMutation.isPending}
          />
        </View>
      </BentoModal>

      {/* Quick-Log Custom Meal Modal */}
      <BentoModal
        visible={Boolean(loggingMeal)}
        onClose={() => setLoggingMeal(null)}
      >
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-lg text-text-primary">
              {loggingMeal?.name}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Registrar en Hoy
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal"
            hitSlop={8}
            onPress={() => setLoggingMeal(null)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        <View className="mb-4 flex-row flex-wrap gap-2">
          {MEAL_TYPE_ORDER.map((type) => {
            const active = logMealType === type;
            return (
              <ScalePressable
                key={type}
                haptic="selection"
                onPress={() => setLogMealType(type)}
                className={`rounded-full border px-3 py-1.5 ${
                  active
                    ? 'border-lime-accent bg-lime-accent/15'
                    : 'border-border-subtle bg-surface-elevated'
                }`}
              >
                <AppText
                  weight={active ? 'bold' : 'medium'}
                  className={`text-xs ${
                    active ? 'text-accent-fg' : 'text-text-secondary'
                  }`}
                >
                  {MEAL_TYPE_LABELS[type].split(' / ')[0]}
                </AppText>
              </ScalePressable>
            );
          })}
        </View>

        <Input
          label="Porciones"
          keyboardType="decimal-pad"
          tabular
          value={servingsInput}
          onChangeText={setServingsInput}
        />

        <View className="mt-3 flex-row gap-2">
          {['0.5', '1', '1.5', '2'].map((preset) => {
            const active = servingsInput.replace(',', '.') === preset;
            return (
              <ScalePressable
                key={preset}
                haptic="selection"
                onPress={() => setServingsInput(preset)}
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

        {scaledMealPreview ? (
          <View className="mt-4 flex-row justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-4">
            <View className="items-center">
              <AppText weight="extrabold" tabular className="text-lg text-accent-fg">
                {Math.round(scaledMealPreview.kcal)}
              </AppText>
              <AppText className="text-[11px] text-text-secondary">kcal</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {scaledMealPreview.protein_g}g
              </AppText>
              <AppText className="text-[11px] text-sky-600 dark:text-sky-400">Proteína</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {scaledMealPreview.carbs_g}g
              </AppText>
              <AppText className="text-[11px] text-amber-600 dark:text-amber-400">Carbs</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {scaledMealPreview.fat_g}g
              </AppText>
              <AppText className="text-[11px] text-rose-600 dark:text-rose-400">Grasas</AppText>
            </View>
          </View>
        ) : null}

        {logError ? (
          <AppText className="mt-3 text-xs text-rose-600 dark:text-rose-400">{logError}</AppText>
        ) : null}

        <Button
          className="mt-5"
          title="Registrar en Hoy"
          onPress={handleConfirmLogMeal}
          loading={logCustomMealMutation.isPending}
        />
      </BentoModal>
    </Screen>
  );
}
