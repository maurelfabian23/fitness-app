import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Plus, Trash2, Utensils, X } from 'lucide-react-native';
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
import { scaleFoodMacros } from '@/src/features/diet/nutrition';
import {
  useAddCustomMealItem,
  useCustomMeal,
  useDeleteCustomMeal,
  useDeleteCustomMealItem,
  useUpdateCustomMeal,
} from '@/src/features/diet/plansHooks';
import { hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { Food } from '@/src/types/database';

export default function CustomMealDetailScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const mealId = typeof params.id === 'string' ? params.id : '';

  const mealQuery = useCustomMeal(mealId);
  const updateMealMutation = useUpdateCustomMeal(mealId);
  const deleteMealMutation = useDeleteCustomMeal();
  const addItemMutation = useAddCustomMealItem(mealId);
  const deleteItemMutation = useDeleteCustomMealItem(mealId);

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftDescription, setDraftDescription] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);

  // Add ingredient modal
  const [pickerVisible, setPickerVisible] = useState(false);
  const [foodSearch, setFoodSearch] = useState('');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [gramsInput, setGramsInput] = useState('100');
  const [pickerError, setPickerError] = useState<string | null>(null);
  const foodsQuery = useFoods(foodSearch);

  const meal = mealQuery.data;
  const name = draftName ?? meal?.name ?? '';
  const description = draftDescription ?? meal?.description ?? '';

  const parsedGrams = Number(gramsInput.replace(',', '.')) || 0;
  const scaledPreview = useMemo(() => {
    if (!selectedFood) return null;
    return scaleFoodMacros(selectedFood, parsedGrams);
  }, [selectedFood, parsedGrams]);

  const handleSaveDetails = async () => {
    setSaveFeedback(null);
    setSaveError(null);
    if (!name.trim()) {
      setSaveError('El nombre del plato es obligatorio.');
      return;
    }

    try {
      await updateMealMutation.mutateAsync({
        name,
        description: description.trim() || null,
      });
      setDraftName(null);
      setDraftDescription(null);
      hapticSuccess();
      setSaveFeedback('Cambios guardados.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const handleDeleteMeal = async () => {
    try {
      await deleteMealMutation.mutateAsync(mealId);
      setConfirmDeleteVisible(false);
      router.back();
    } catch (err) {
      setConfirmDeleteVisible(false);
      setSaveError(err instanceof Error ? err.message : 'No se pudo eliminar.');
    }
  };

  const handleAddIngredient = async () => {
    if (!selectedFood) return;
    setPickerError(null);
    if (!Number.isFinite(parsedGrams) || parsedGrams <= 0) {
      setPickerError('Ingresa una cantidad mayor a 0 g.');
      return;
    }

    try {
      await addItemMutation.mutateAsync({
        food_id: selectedFood.id,
        quantity_g: parsedGrams,
      });
      hapticSuccess();
      setSelectedFood(null);
      setPickerVisible(false);
    } catch (err) {
      setPickerError(
        err instanceof Error ? err.message : 'No se pudo agregar el ingrediente.'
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
          Editar plato frecuente
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar plato"
          hitSlop={6}
          disabled={deleteMealMutation.isPending}
          onPress={() => setConfirmDeleteVisible(true)}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface active:bg-rose-500/15"
        >
          <Trash2 size={18} color={colors.danger} />
        </Pressable>
      </View>

      {mealQuery.isLoading ? (
        <View className="items-center py-12">
          <ActivityIndicator size="small" color={colors.accentFg} />
        </View>
      ) : mealQuery.isError ? (
        <Card className="items-center gap-3 py-8">
          <AppText weight="bold" className="text-base text-text-primary">
            No pudimos cargar este plato
          </AppText>
          <AppText className="text-center text-xs text-rose-600 dark:text-rose-400">
            Revisa tu conexión e intenta de nuevo.
          </AppText>
          <Button
            className="w-full"
            variant="secondary"
            title="Reintentar"
            onPress={() => mealQuery.refetch()}
          />
        </Card>
      ) : !meal ? (
        <Card className="items-center py-8">
          <AppText weight="bold" className="text-base text-text-primary">
            Plato no encontrado
          </AppText>
        </Card>
      ) : (
        <>
          {/* Totals Bento Card */}
          <Card variant="accent" className="mb-5">
            <AppText weight="semibold" className="text-xs text-accent-fg">
              Totales por 1 porción ({Math.round(meal.totals.total_g)} g)
            </AppText>
            <View className="mt-3 flex-row justify-between">
              <View>
                <AppText weight="extrabold" tabular className="text-2xl text-text-primary">
                  {Math.round(meal.totals.kcal)}
                </AppText>
                <AppText className="text-[11px] text-text-secondary">kcal</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-sky-600 dark:text-sky-400">
                  {meal.totals.protein_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Proteína</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-amber-600 dark:text-amber-400">
                  {meal.totals.carbs_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Carbs</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-rose-600 dark:text-rose-400">
                  {meal.totals.fat_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Grasas</AppText>
              </View>
            </View>
          </Card>

          {/* Details Card */}
          <Card className="mb-6 gap-3.5">
            <Input
              label="Nombre del plato"
              value={name}
              onChangeText={setDraftName}
              placeholder="Ej. Bowl post-entreno"
            />
            <Input
              label="Descripción (opcional)"
              value={description}
              onChangeText={setDraftDescription}
              placeholder="Notas rápidas"
            />
            {saveError ? (
              <AppText className="text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </AppText>
            ) : null}
            {saveFeedback ? (
              <AppText className="text-xs text-accent-fg">{saveFeedback}</AppText>
            ) : null}
            <Button
              title="Guardar detalles"
              variant="secondary"
              onPress={handleSaveDetails}
              loading={updateMealMutation.isPending}
            />
          </Card>

          {/* Ingredients Section */}
          <SectionHeader
            title="Ingredientes"
            subtitle="Alimentos que componen este plato"
            rightSlot={
              <Pressable
                onPress={() => {
                  setSelectedFood(null);
                  setFoodSearch('');
                  setPickerError(null);
                  setPickerVisible(true);
                }}
                className="flex-row items-center gap-1 rounded-full bg-lime-accent px-3.5 py-2 active:bg-lime-pressed"
              >
                <Plus size={15} color={colors.onAccent} strokeWidth={2.5} />
                <AppText weight="bold" className="text-xs text-on-accent">
                  Ingrediente
                </AppText>
              </Pressable>
            }
          />

          {meal.items.length === 0 ? (
            <Card className="items-center py-8">
              <Utensils size={24} color={colors.accentFg} />
              <AppText weight="bold" className="mt-3 text-base text-text-primary">
                Sin ingredientes todavía
              </AppText>
              <AppText className="mt-1 text-center text-xs text-text-secondary">
                Agrega alimentos del catálogo para calcular los macros de este plato.
              </AppText>
            </Card>
          ) : (
            <View className="gap-2.5">
              {meal.items.map((item) => {
                const scaled = item.food
                  ? scaleFoodMacros(item.food, item.quantity_g)
                  : null;
                return (
                  <Card key={item.id} className="p-4">
                    <View className="flex-row items-center justify-between gap-3">
                      <View className="flex-1">
                        <AppText weight="bold" className="text-sm text-text-primary">
                          {item.food?.name ?? 'Alimento'}
                        </AppText>
                        <View className="mt-1 flex-row flex-wrap gap-x-2">
                          <AppText tabular className="text-xs text-text-secondary">
                            {Math.round(item.quantity_g)}g
                          </AppText>
                          {scaled ? (
                            <>
                              <AppText weight="semibold" tabular className="text-xs text-text-primary">
                                {Math.round(scaled.kcal)} kcal
                              </AppText>
                              <AppText tabular className="text-xs text-text-secondary">
                                P {scaled.protein_g}g
                              </AppText>
                              <AppText tabular className="text-xs text-text-secondary">
                                C {scaled.carbs_g}g
                              </AppText>
                              <AppText tabular className="text-xs text-text-secondary">
                                G {scaled.fat_g}g
                              </AppText>
                            </>
                          ) : null}
                        </View>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Quitar ${item.food?.name ?? 'ingrediente'}`}
                        hitSlop={8}
                        disabled={deleteItemMutation.isPending}
                        onPress={() => deleteItemMutation.mutate(item.id)}
                        className="h-9 w-9 items-center justify-center rounded-full active:bg-rose-500/15"
                      >
                        <Trash2 size={15} color={colors.danger} />
                      </Pressable>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </>
      )}

      {/* Ingredient Picker Modal */}
      <BentoModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        contentStyle={{ maxHeight: '82%' }}
      >
        <View className="mb-4 flex-row items-center justify-between">
          <AppText weight="bold" className="text-lg text-text-primary">
            {selectedFood ? selectedFood.name : 'Seleccionar ingrediente'}
          </AppText>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de ingredientes"
            hitSlop={8}
            onPress={() => setPickerVisible(false)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        {!selectedFood ? (
          <>
            <Input
              label="Buscar ingrediente"
              accessibilityLabel="Buscar alimento para agregar"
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
                className="max-h-96"
                showsVerticalScrollIndicator={false}
                contentContainerClassName="gap-2 pb-4"
                renderItem={({ item: food }) => (
                  <Pressable
                    onPress={() => {
                      hapticSelection();
                      setSelectedFood(food);
                      setGramsInput(String(Math.round(food.serving_size_g || 100)));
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
        ) : (
          <View className="gap-3">
            <Input
              label="Cantidad (g)"
              keyboardType="decimal-pad"
              tabular
              value={gramsInput}
              onChangeText={setGramsInput}
            />
            {scaledPreview ? (
              <View className="flex-row justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-4">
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
                onPress={() => setSelectedFood(null)}
              />
              <Button
                className="flex-1"
                title="Agregar"
                onPress={handleAddIngredient}
                loading={addItemMutation.isPending}
              />
            </View>
          </View>
        )}
      </BentoModal>

      {/* Confirm Delete Custom Meal Modal */}
      <BentoModal
        visible={confirmDeleteVisible}
        onClose={() => setConfirmDeleteVisible(false)}
      >
        <AppText weight="bold" className="text-lg text-text-primary">
          ¿Eliminar este plato frecuente?
        </AppText>
        <AppText className="mt-1.5 text-sm leading-5 text-text-secondary">
          Se borrará &ldquo;{meal?.name}&rdquo; y sus ingredientes de tus plantillas. Los
          registros ya guardados en días anteriores se conservarán.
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
            loading={deleteMealMutation.isPending}
            onPress={handleDeleteMeal}
          />
        </View>
      </BentoModal>
    </Screen>
  );
}
