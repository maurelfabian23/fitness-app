import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Camera,
  Globe,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import { useAuth } from '@/src/features/auth/AuthProvider';
import type { LoggableFood } from '@/src/features/diet/api';
import {
  useCreateFood,
  useDeleteFood,
  useFoods,
  useLogFoodItem,
  useOpenFoodFactsSearch,
} from '@/src/features/diet/hooks';
import { scaleFoodMacros, toLocalISODate } from '@/src/features/diet/nutrition';
import type { CustomMealWithDetails } from '@/src/features/diet/plansApi';
import { useCustomMeals, useLogCustomMeal } from '@/src/features/diet/plansHooks';
import { scaleCustomMealTotals } from '@/src/features/diet/plansMath';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from '@/src/features/diet/types';
import { hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { MealType } from '@/src/types/database';

type AddFoodTab = 'catalog' | 'meals' | 'off' | 'create';

function normalizeMealType(raw?: string): MealType {
  if (
    raw === 'breakfast' ||
    raw === 'lunch' ||
    raw === 'snack' ||
    raw === 'dinner'
  ) {
    return raw;
  }
  return 'breakfast';
}

export default function AddFoodScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ mealType?: string; date?: string }>();

  const logDate =
    typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : toLocalISODate();

  const [mealType, setMealType] = useState<MealType>(() =>
    normalizeMealType(typeof params.mealType === 'string' ? params.mealType : undefined)
  );
  const [activeTab, setActiveTab] = useState<AddFoodTab>('catalog');

  // Catalog search
  const [catalogSearch, setCatalogSearch] = useState('');
  const foodsQuery = useFoods(catalogSearch);
  const deleteFoodMutation = useDeleteFood();

  // Open Food Facts search
  const [offInput, setOffInput] = useState('');
  const [offSubmitted, setOffSubmitted] = useState('');
  const offQuery = useOpenFoodFactsSearch(offSubmitted, activeTab === 'off');

  // Create custom food form
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [servingG, setServingG] = useState('100');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('0');
  const [carbs, setCarbs] = useState('0');
  const [fat, setFat] = useState('0');
  const [createError, setCreateError] = useState<string | null>(null);
  const createFoodMutation = useCreateFood();

  // Quantity bottom sheet state (foods)
  const [selectedFood, setSelectedFood] = useState<LoggableFood | null>(null);
  const [quantityInput, setQuantityInput] = useState('100');
  const [logError, setLogError] = useState<string | null>(null);
  const logFoodMutation = useLogFoodItem(logDate);

  // Custom meals tab & serving bottom sheet
  const customMealsQuery = useCustomMeals();
  const logCustomMealMutation = useLogCustomMeal(logDate);
  const [selectedMeal, setSelectedMeal] = useState<CustomMealWithDetails | null>(null);
  const [servingsInput, setServingsInput] = useState('1');
  const [mealLogError, setMealLogError] = useState<string | null>(null);

  const openFoodSheet = (food: LoggableFood) => {
    setLogError(null);
    setSelectedFood(food);
    setQuantityInput(String(Math.round(food.serving_size_g || 100)));
  };

  const parsedQty = Number(quantityInput.replace(',', '.')) || 0;
  const scaledPreview = useMemo(() => {
    if (!selectedFood) return null;
    return scaleFoodMacros(selectedFood, parsedQty);
  }, [selectedFood, parsedQty]);

  const handleConfirmLog = async () => {
    if (!selectedFood) return;
    setLogError(null);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setLogError('Ingresa una cantidad mayor a 0 g.');
      return;
    }

    try {
      await logFoodMutation.mutateAsync({
        mealType,
        food: selectedFood,
        quantityG: parsedQty,
      });
      hapticSuccess();
      setSelectedFood(null);
      router.back();
    } catch (err) {
      setLogError(
        err instanceof Error ? err.message : 'No se pudo registrar el alimento.'
      );
    }
  };

  const parsedServings = Number(servingsInput.replace(',', '.')) || 0;
  const scaledMealPreview = useMemo(() => {
    if (!selectedMeal) return null;
    return scaleCustomMealTotals(selectedMeal.totals, parsedServings);
  }, [selectedMeal, parsedServings]);

  const handleConfirmLogMeal = async () => {
    if (!selectedMeal) return;
    setMealLogError(null);
    if (!Number.isFinite(parsedServings) || parsedServings <= 0) {
      setMealLogError('Ingresa una porción mayor a 0.');
      return;
    }

    try {
      await logCustomMealMutation.mutateAsync({
        mealType,
        meal: selectedMeal,
        servings: parsedServings,
      });
      hapticSuccess();
      setSelectedMeal(null);
      router.back();
    } catch (err) {
      setMealLogError(
        err instanceof Error ? err.message : 'No se pudo registrar el plato.'
      );
    }
  };

  const handleCreateFood = async (andLogNow: boolean) => {
    setCreateError(null);
    const parsedServing = Number(servingG.replace(',', '.'));
    const parsedKcal = Number(kcal.replace(',', '.'));
    const parsedProtein = Number(protein.replace(',', '.')) || 0;
    const parsedCarbs = Number(carbs.replace(',', '.')) || 0;
    const parsedFat = Number(fat.replace(',', '.')) || 0;

    if (!name.trim()) {
      setCreateError('Ingresa el nombre del alimento.');
      return;
    }
    if (!Number.isFinite(parsedServing) || parsedServing <= 0) {
      setCreateError('La porción base debe ser mayor a 0 g.');
      return;
    }
    if (!Number.isFinite(parsedKcal) || parsedKcal < 0) {
      setCreateError('Ingresa las calorías de la porción base.');
      return;
    }

    try {
      const created = await createFoodMutation.mutateAsync({
        name,
        brand: brand.trim() || null,
        serving_size_g: parsedServing,
        kcal: parsedKcal,
        protein_g: parsedProtein,
        carbs_g: parsedCarbs,
        fat_g: parsedFat,
      });

      if (andLogNow) {
        await logFoodMutation.mutateAsync({
          mealType,
          food: created,
          quantityG: created.serving_size_g,
        });
        hapticSuccess();
        router.back();
      } else {
        hapticSuccess();
        setName('');
        setBrand('');
        setKcal('');
        setProtein('0');
        setCarbs('0');
        setFat('0');
        setActiveTab('catalog');
      }
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'No se pudo guardar el alimento.'
      );
    }
  };

  const quickGrams = useMemo(() => {
    const base = Math.round(selectedFood?.serving_size_g || 100);
    const set = new Set<number>([base, 50, 100, 150, 200]);
    return Array.from(set).sort((a, b) => a - b);
  }, [selectedFood?.serving_size_g]);

  return (
    <Screen keyboardAvoiding animateEntrance contentClassName="pb-12">
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </ScalePressable>
        <View className="flex-1 items-center px-3">
          <AppText weight="bold" className="text-lg text-text-primary">
            Agregar alimento
          </AppText>
          <AppText tabular className="text-xs text-text-secondary">
            {logDate}
          </AppText>
        </View>
        <View className="h-11 w-11" />
      </View>

      {/* AI Photo Scanner Shortcut */}
      <ScalePressable
        onPress={() =>
          router.push({
            pathname: '/food/scan',
            params: { date: logDate, mealType, initialMode: 'daily' },
          })
        }
        className="mb-4 flex-row items-center justify-between rounded-3xl border border-lime-accent/30 bg-surface p-4 active:bg-surface-elevated"
      >
        <View className="flex-1 flex-row items-center gap-3 pr-2">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-lime-accent/15">
            <Camera size={20} color={colors.accentFg} />
          </View>
          <View className="flex-1">
            <AppText weight="bold" className="text-sm text-text-primary">
              Escanear plato con IA
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Detecta calorías y macros desde una foto
            </AppText>
          </View>
        </View>
        <View className="rounded-full bg-lime-accent px-3 py-1">
          <AppText weight="bold" className="text-[11px] text-on-accent">
            Foto IA
          </AppText>
        </View>
      </ScalePressable>

      {/* Meal Type Selector */}
      <View className="mb-4 flex-row flex-wrap gap-2">
        {MEAL_TYPE_ORDER.map((type) => {
          const active = mealType === type;
          return (
            <Pressable
              key={type}
              onPress={() => {
                hapticSelection();
                setMealType(type);
              }}
              className={`rounded-full border px-3.5 py-2 ${
                active
                  ? 'border-lime-accent bg-lime-accent/15'
                  : 'border-border-subtle bg-surface'
              }`}
            >
              <AppText
                weight={active ? 'bold' : 'medium'}
                className={`text-xs ${active ? 'text-accent-fg' : 'text-text-secondary'}`}
              >
                {MEAL_TYPE_LABELS[type].split(' / ')[0]}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Source Tabs */}
      <View className="mb-5 flex-row rounded-full border border-border-subtle bg-surface p-1">
        {(
          [
            { key: 'catalog', label: 'Catálogo' },
            { key: 'meals', label: 'Platos' },
            { key: 'off', label: 'Open Food' },
            { key: 'create', label: 'Crear' },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                hapticSelection();
                setActiveTab(tab.key);
              }}
              className={`flex-1 items-center rounded-full py-2.5 ${
                active ? 'bg-lime-accent' : ''
              }`}
            >
              <AppText
                weight={active ? 'bold' : 'medium'}
                className={`text-xs ${active ? 'text-on-accent' : 'text-text-secondary'}`}
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* Tab 1: Catalog (Own + Seed Foods) */}
      {activeTab === 'catalog' ? (
        <View className="gap-3">
          <Input
            label="Buscar alimento"
            accessibilityLabel="Buscar en tu catálogo de alimentos"
            placeholder="Nombre o marca en tu catálogo..."
            value={catalogSearch}
            onChangeText={setCatalogSearch}
            autoCorrect={false}
          />

          {foodsQuery.isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator size="small" color={colors.accentFg} />
              <AppText className="mt-2 text-xs text-text-secondary">
                Cargando catálogo...
              </AppText>
            </View>
          ) : foodsQuery.isError ? (
            <Card className="items-center gap-3 py-6">
              <AppText className="text-center text-sm text-rose-600 dark:text-rose-400">
                No se pudo cargar el catálogo de alimentos.
              </AppText>
              <Button
                className="w-full"
                variant="secondary"
                title="Reintentar"
                onPress={() => foodsQuery.refetch()}
              />
            </Card>
          ) : (foodsQuery.data?.length ?? 0) === 0 ? (
            <Card className="items-center py-8">
              <Utensils size={24} color={colors.accentFg} />
              <AppText weight="bold" className="mt-3 text-base text-text-primary">
                Sin resultados en tu catálogo
              </AppText>
              <AppText className="mt-1 text-center text-xs text-text-secondary">
                Prueba buscando en Open Food Facts o crea tu propio alimento.
              </AppText>
            </Card>
          ) : (
            foodsQuery.data?.map((food) => {
              const isOwn = Boolean(user && food.user_id === user.id);
              return (
                <Card key={food.id} className="p-4">
                  <View className="flex-row items-center justify-between gap-3">
                    <Pressable
                      onPress={() => openFoodSheet(food)}
                      className="flex-1"
                    >
                      <View className="flex-row items-center gap-2">
                        <AppText
                          weight="bold"
                          className="flex-shrink text-sm text-text-primary"
                          numberOfLines={1}
                        >
                          {food.name}
                        </AppText>
                        <View
                          className={`rounded-full px-2 py-0.5 ${
                            isOwn ? 'bg-lime-accent/15' : 'bg-surface-elevated'
                          }`}
                        >
                          <AppText
                            weight="semibold"
                            className={`text-[10px] ${
                              isOwn ? 'text-accent-fg' : 'text-text-secondary'
                            }`}
                          >
                            {isOwn ? 'Propio' : 'Base'}
                          </AppText>
                        </View>
                      </View>
                      <View className="mt-1 flex-row flex-wrap gap-x-2">
                        <AppText tabular className="text-xs text-text-secondary">
                          {food.serving_label}
                        </AppText>
                        <AppText weight="semibold" tabular className="text-xs text-text-primary">
                          {Math.round(food.kcal)} kcal
                        </AppText>
                        <AppText tabular className="text-xs text-text-secondary">
                          P {food.protein_g}g
                        </AppText>
                        <AppText tabular className="text-xs text-text-secondary">
                          C {food.carbs_g}g
                        </AppText>
                        <AppText tabular className="text-xs text-text-secondary">
                          G {food.fat_g}g
                        </AppText>
                      </View>
                    </Pressable>

                    <View className="flex-row items-center gap-2">
                      {isOwn ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Eliminar ${food.name}`}
                          hitSlop={8}
                          onPress={() => deleteFoodMutation.mutate(food.id)}
                          className="h-9 w-9 items-center justify-center rounded-full active:bg-rose-500/15"
                        >
                          <Trash2 size={15} color={colors.danger} />
                        </Pressable>
                      ) : null}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Agregar ${food.name}`}
                        hitSlop={8}
                        onPress={() => openFoodSheet(food)}
                        className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15 active:bg-lime-accent/30"
                      >
                        <Plus size={17} color={colors.accentFg} />
                      </Pressable>
                    </View>
                  </View>
                </Card>
              );
            })
          )}
        </View>
      ) : null}

      {/* Tab 2: Custom Meals */}
      {activeTab === 'meals' ? (
        <View className="gap-3">
          {customMealsQuery.isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator size="small" color={colors.accentFg} />
              <AppText className="mt-2 text-xs text-text-secondary">
                Cargando tus platos frecuentes...
              </AppText>
            </View>
          ) : customMealsQuery.isError ? (
            <Card className="items-center gap-3 py-6">
              <AppText className="text-center text-sm text-rose-600 dark:text-rose-400">
                No pudimos cargar tus platos frecuentes.
              </AppText>
              <Button
                className="w-full"
                variant="secondary"
                title="Reintentar"
                onPress={() => customMealsQuery.refetch()}
              />
            </Card>
          ) : (customMealsQuery.data?.length ?? 0) === 0 ? (
            <Card className="items-center py-8">
              <Utensils size={24} color={colors.accentFg} />
              <AppText weight="bold" className="mt-3 text-base text-text-primary">
                Sin platos frecuentes todavía
              </AppText>
              <AppText className="mt-1 px-4 text-center text-xs text-text-secondary">
                Crea platos frecuentes en la pestaña Planes para registrarlos aquí en un
                toque.
              </AppText>
              <Button
                className="mt-4 w-full"
                variant="secondary"
                title="Ir a Planes"
                onPress={() => router.replace('/(tabs)/plans')}
              />
            </Card>
          ) : (
            customMealsQuery.data?.map((meal) => (
              <Card key={meal.id} className="p-4">
                <Pressable
                  disabled={meal.items.length === 0}
                  onPress={() => {
                    setMealLogError(null);
                    setServingsInput('1');
                    setSelectedMeal(meal);
                  }}
                  className={`flex-row items-center justify-between gap-3 ${
                    meal.items.length === 0 ? 'opacity-45' : ''
                  }`}
                >
                  <View className="flex-1">
                    <AppText weight="bold" className="text-sm text-text-primary" numberOfLines={1}>
                      {meal.name}
                    </AppText>
                    {meal.items.length === 0 ? (
                      <AppText className="mt-1 text-xs text-text-secondary">
                        Sin ingredientes cargados
                      </AppText>
                    ) : (
                      <View className="mt-1 flex-row flex-wrap gap-x-2">
                        <AppText tabular className="text-xs text-text-secondary">
                          1x ({Math.round(meal.totals.total_g)}g)
                        </AppText>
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
                      </View>
                    )}
                  </View>
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
                    <Plus size={17} color={colors.accentFg} />
                  </View>
                </Pressable>
              </Card>
            ))
          )}
        </View>
      ) : null}

      {/* Tab 3: Open Food Facts */}
      {activeTab === 'off' ? (
        <View className="gap-3">
          <View className="flex-row items-end gap-2">
            <Input
              containerClassName="flex-1"
              label="Buscar producto"
              accessibilityLabel="Buscar producto en Open Food Facts"
              placeholder="Ej. avena, yogur griego, atún..."
              value={offInput}
              onChangeText={setOffInput}
              returnKeyType="search"
              onSubmitEditing={() => setOffSubmitted(offInput.trim())}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buscar en Open Food Facts"
              onPress={() => setOffSubmitted(offInput.trim())}
              className="h-[52px] w-[52px] items-center justify-center rounded-2xl bg-lime-accent active:bg-lime-pressed"
            >
              <Search size={20} color={colors.onAccent} />
            </Pressable>
          </View>

          {offSubmitted.length < 2 ? (
            <Card className="items-center py-8">
              <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-lime-accent/15">
                <Globe size={22} color={colors.accentFg} />
              </View>
              <AppText weight="bold" className="text-base text-text-primary">
                Busca en Open Food Facts
              </AppText>
              <AppText className="mt-1 px-4 text-center text-xs text-text-secondary">
                Escribe al menos 2 letras y presiona la lupa para consultar productos
                empaquetados y sus valores por 100g.
              </AppText>
            </Card>
          ) : offQuery.isFetching ? (
            <View className="items-center py-10">
              <ActivityIndicator size="small" color={colors.accentFg} />
              <AppText className="mt-2 text-xs text-text-secondary">
                Buscando en Open Food Facts...
              </AppText>
            </View>
          ) : offQuery.isError ? (
            <Card className="items-center gap-3 py-6">
              <AppText className="text-center text-sm text-rose-600 dark:text-rose-400">
                {offQuery.error instanceof Error
                  ? offQuery.error.message
                  : 'No pudimos completar la búsqueda.'}
              </AppText>
              <Button
                className="w-full"
                variant="secondary"
                title="Reintentar"
                onPress={() => offQuery.refetch()}
              />
            </Card>
          ) : (offQuery.data?.length ?? 0) === 0 ? (
            <Card className="items-center py-8">
              <AppText weight="bold" className="text-base text-text-primary">
                Sin coincidencias
              </AppText>
              <AppText className="mt-1 text-center text-xs text-text-secondary">
                Intenta con otro término o créalo en &ldquo;Crear propio&rdquo;.
              </AppText>
            </Card>
          ) : (
            offQuery.data?.map((candidate) => (
              <Card key={candidate.external_id} className="p-4">
                <Pressable
                  onPress={() => openFoodSheet(candidate)}
                  className="flex-row items-center justify-between gap-3"
                >
                  <View className="flex-1">
                    <AppText
                      weight="bold"
                      className="text-sm text-text-primary"
                      numberOfLines={1}
                    >
                      {candidate.name}
                    </AppText>
                    {candidate.brand ? (
                      <AppText
                        className="mt-0.5 text-xs text-text-muted"
                        numberOfLines={1}
                      >
                        {candidate.brand}
                      </AppText>
                    ) : null}
                    <View className="mt-1 flex-row flex-wrap gap-x-2">
                      <AppText tabular className="text-xs text-text-secondary">
                        100g
                      </AppText>
                      <AppText weight="semibold" tabular className="text-xs text-text-primary">
                        {Math.round(candidate.kcal)} kcal
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        P {candidate.protein_g}g
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        C {candidate.carbs_g}g
                      </AppText>
                      <AppText tabular className="text-xs text-text-secondary">
                        G {candidate.fat_g}g
                      </AppText>
                    </View>
                  </View>
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-accent/15">
                    <Plus size={17} color={colors.accentFg} />
                  </View>
                </Pressable>
              </Card>
            ))
          )}
        </View>
      ) : null}

      {/* Tab 3: Create Custom Food */}
      {activeTab === 'create' ? (
        <Card className="gap-4">
          <AppText weight="bold" className="text-base text-text-primary">
            Nuevo alimento propio
          </AppText>

          <Input
            label="Nombre del alimento"
            placeholder="Ej. Tortilla de claras con espinaca"
            value={name}
            onChangeText={setName}
          />

          <Input
            label="Marca (opcional)"
            placeholder="Ej. Casero"
            value={brand}
            onChangeText={setBrand}
          />

          <View className="flex-row gap-3">
            <Input
              containerClassName="flex-1"
              label="Porción base (g)"
              keyboardType="decimal-pad"
              tabular
              value={servingG}
              onChangeText={setServingG}
            />
            <Input
              containerClassName="flex-1"
              label="Calorías (kcal)"
              keyboardType="decimal-pad"
              tabular
              placeholder="Ej. 180"
              value={kcal}
              onChangeText={setKcal}
            />
          </View>

          <View className="flex-row gap-3">
            <Input
              containerClassName="flex-1"
              label="Proteína (g)"
              keyboardType="decimal-pad"
              tabular
              value={protein}
              onChangeText={setProtein}
            />
            <Input
              containerClassName="flex-1"
              label="Carbs (g)"
              keyboardType="decimal-pad"
              tabular
              value={carbs}
              onChangeText={setCarbs}
            />
            <Input
              containerClassName="flex-1"
              label="Grasas (g)"
              keyboardType="decimal-pad"
              tabular
              value={fat}
              onChangeText={setFat}
            />
          </View>

          {createError ? (
            <View className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
              <AppText className="text-xs text-rose-600 dark:text-rose-400">
                {createError}
              </AppText>
            </View>
          ) : null}

          <View className="gap-2.5 pt-1">
            <Button
              title={`Guardar y agregar a ${MEAL_TYPE_LABELS[mealType].split(' / ')[0]}`}
              onPress={() => handleCreateFood(true)}
              loading={createFoodMutation.isPending || logFoodMutation.isPending}
            />
            <Button
              title="Solo guardar en mi catálogo"
              variant="secondary"
              onPress={() => handleCreateFood(false)}
              disabled={createFoodMutation.isPending || logFoodMutation.isPending}
            />
          </View>
        </Card>
      ) : null}

      {/* Quantity Selection Bottom Sheet */}
      <BentoModal
        visible={Boolean(selectedFood)}
        onClose={() => setSelectedFood(null)}
      >
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-lg text-text-primary">
              {selectedFood?.name}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Para {MEAL_TYPE_LABELS[mealType]}
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de cantidad"
            hitSlop={8}
            onPress={() => setSelectedFood(null)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        <Input
          label="Cantidad consumida (g)"
          keyboardType="decimal-pad"
          tabular
          value={quantityInput}
          onChangeText={setQuantityInput}
        />

        <View className="mt-3 flex-row flex-wrap gap-2">
          {quickGrams.map((g) => {
            const isSelected = Math.round(parsedQty) === g;
            return (
              <ScalePressable
                key={g}
                haptic="selection"
                onPress={() => setQuantityInput(String(g))}
                className={`rounded-full border px-3.5 py-1.5 ${
                  isSelected
                    ? 'border-lime-accent bg-lime-accent/15'
                    : 'border-border-subtle bg-surface-elevated'
                }`}
              >
                <AppText
                  weight="semibold"
                  tabular
                  className={`text-xs ${
                    isSelected ? 'text-accent-fg' : 'text-text-secondary'
                  }`}
                >
                  {g} g
                </AppText>
              </ScalePressable>
            );
          })}
        </View>

        {scaledPreview ? (
          <View className="mt-4 flex-row justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-4">
            <View className="items-center">
              <AppText weight="extrabold" tabular className="text-lg text-accent-fg">
                {Math.round(scaledPreview.kcal)}
              </AppText>
              <AppText className="text-[11px] text-text-secondary">kcal</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {scaledPreview.protein_g}g
              </AppText>
              <AppText className="text-[11px] text-sky-600 dark:text-sky-400">Proteína</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {scaledPreview.carbs_g}g
              </AppText>
              <AppText className="text-[11px] text-amber-600 dark:text-amber-400">Carbs</AppText>
            </View>
            <View className="items-center">
              <AppText weight="bold" tabular className="text-lg text-text-primary">
                {scaledPreview.fat_g}g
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
          title={`Agregar a ${MEAL_TYPE_LABELS[mealType].split(' / ')[0]}`}
          onPress={handleConfirmLog}
          loading={logFoodMutation.isPending}
        />
      </BentoModal>

      {/* Custom Meal Servings Bottom Sheet */}
      <BentoModal
        visible={Boolean(selectedMeal)}
        onClose={() => setSelectedMeal(null)}
      >
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-lg text-text-primary">
              {selectedMeal?.name}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              Para {MEAL_TYPE_LABELS[mealType]}
            </AppText>
          </View>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de porciones"
            hitSlop={8}
            onPress={() => setSelectedMeal(null)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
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
            const isSelected = servingsInput.replace(',', '.') === preset;
            return (
              <ScalePressable
                key={preset}
                haptic="selection"
                onPress={() => setServingsInput(preset)}
                className={`rounded-full border px-3.5 py-1.5 ${
                  isSelected
                    ? 'border-lime-accent bg-lime-accent/15'
                    : 'border-border-subtle bg-surface-elevated'
                }`}
              >
                <AppText
                  weight="semibold"
                  tabular
                  className={`text-xs ${
                    isSelected ? 'text-accent-fg' : 'text-text-secondary'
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

        {mealLogError ? (
          <AppText className="mt-3 text-xs text-rose-600 dark:text-rose-400">
            {mealLogError}
          </AppText>
        ) : null}

        <Button
          className="mt-5"
          title={`Agregar a ${MEAL_TYPE_LABELS[mealType].split(' / ')[0]}`}
          onPress={handleConfirmLogMeal}
          loading={logCustomMealMutation.isPending}
        />
      </BentoModal>
    </Screen>
  );
}
