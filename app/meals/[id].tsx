import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Plus, Trash2, Utensils, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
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
import type { Food } from '@/src/types/database';

export default function CustomMealDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
      setSaveFeedback('Cambios guardados.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const handleDeleteMeal = async () => {
    try {
      await deleteMealMutation.mutateAsync(mealId);
      router.back();
    } catch (err) {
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
      setSelectedFood(null);
      setPickerVisible(false);
    } catch (err) {
      setPickerError(
        err instanceof Error ? err.message : 'No se pudo agregar el ingrediente.'
      );
    }
  };

  return (
    <Screen keyboardAvoiding contentClassName="pb-12">
      <View className="mb-5 flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <ArrowLeft size={20} color="#FFFFFF" />
        </Pressable>
        <AppText weight="bold" className="text-lg text-white">
          Editar plato frecuente
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Eliminar plato"
          disabled={deleteMealMutation.isPending}
          onPress={handleDeleteMeal}
          className="h-11 w-11 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10"
        >
          <Trash2 size={18} color="#FB7185" />
        </Pressable>
      </View>

      {mealQuery.isLoading ? (
        <View className="items-center py-12">
          <ActivityIndicator size="small" color="#D2FF57" />
        </View>
      ) : !meal ? (
        <Card className="items-center py-8">
          <AppText weight="bold" className="text-base text-white">
            Plato no encontrado
          </AppText>
        </Card>
      ) : (
        <>
          {/* Totals Bento Card */}
          <Card variant="accent" className="mb-5">
            <AppText weight="semibold" className="text-xs text-lime-accent">
              Totales por 1 porción ({Math.round(meal.totals.total_g)} g)
            </AppText>
            <View className="mt-3 flex-row justify-between">
              <View>
                <AppText weight="extrabold" tabular className="text-2xl text-white">
                  {Math.round(meal.totals.kcal)}
                </AppText>
                <AppText className="text-[11px] text-text-secondary">kcal</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-sky-400">
                  {meal.totals.protein_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Proteína</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-amber-400">
                  {meal.totals.carbs_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Carbs</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-rose-400">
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
              <AppText className="text-xs text-rose-400">{saveError}</AppText>
            ) : null}
            {saveFeedback ? (
              <AppText className="text-xs text-lime-accent">{saveFeedback}</AppText>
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
                <Plus size={15} color="#0D0E10" strokeWidth={2.5} />
                <AppText weight="bold" className="text-xs text-obsidian">
                  Ingrediente
                </AppText>
              </Pressable>
            }
          />

          {meal.items.length === 0 ? (
            <Card className="items-center py-8">
              <Utensils size={24} color="#D2FF57" />
              <AppText weight="bold" className="mt-3 text-base text-white">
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
                        <AppText weight="bold" className="text-sm text-white">
                          {item.food?.name ?? 'Alimento'}
                        </AppText>
                        <AppText tabular className="mt-1 text-xs text-text-secondary">
                          {Math.round(item.quantity_g)}g
                          {scaled
                            ? ` · ${Math.round(scaled.kcal)} kcal · P ${scaled.protein_g}g · C ${scaled.carbs_g}g · G ${scaled.fat_g}g`
                            : ''}
                        </AppText>
                      </View>
                      <Pressable
                        disabled={deleteItemMutation.isPending}
                        onPress={() => deleteItemMutation.mutate(item.id)}
                        className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated active:bg-rose-500/20"
                      >
                        <Trash2 size={15} color="#FB7185" />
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
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <Pressable className="flex-1" onPress={() => setPickerVisible(false)} />
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '82%' }}
            className="rounded-t-[32px] border-t border-border-subtle bg-surface px-5 pt-5"
          >
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-border-subtle" />
            <View className="mb-4 flex-row items-center justify-between">
              <AppText weight="bold" className="text-lg text-white">
                {selectedFood ? selectedFood.name : 'Seleccionar ingrediente'}
              </AppText>
              <Pressable
                onPress={() => setPickerVisible(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
              >
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            {!selectedFood ? (
              <>
                <Input
                  placeholder="Buscar alimento..."
                  value={foodSearch}
                  onChangeText={setFoodSearch}
                  containerClassName="mb-3"
                />
                <ScrollView className="max-h-96" showsVerticalScrollIndicator={false}>
                  <View className="gap-2 pb-4">
                    {foodsQuery.isLoading ? (
                      <ActivityIndicator size="small" color="#D2FF57" />
                    ) : (
                      foodsQuery.data?.map((food) => (
                        <Pressable
                          key={food.id}
                          onPress={() => {
                            setSelectedFood(food);
                            setGramsInput(String(Math.round(food.serving_size_g || 100)));
                          }}
                          className="rounded-2xl border border-border-subtle bg-surface-elevated p-3.5 active:bg-border-subtle"
                        >
                          <AppText weight="semibold" className="text-sm text-white">
                            {food.name}
                          </AppText>
                          <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                            {food.serving_label} · {Math.round(food.kcal)} kcal · P{' '}
                            {food.protein_g}g
                          </AppText>
                        </Pressable>
                      ))
                    )}
                  </View>
                </ScrollView>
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
                      <AppText weight="extrabold" tabular className="text-lg text-lime-accent">
                        {Math.round(scaledPreview.kcal)}
                      </AppText>
                      <AppText className="text-[11px] text-text-secondary">kcal</AppText>
                    </View>
                    <View className="items-center">
                      <AppText weight="bold" tabular className="text-lg text-white">
                        {scaledPreview.protein_g}g
                      </AppText>
                      <AppText className="text-[11px] text-sky-400">Proteína</AppText>
                    </View>
                    <View className="items-center">
                      <AppText weight="bold" tabular className="text-lg text-white">
                        {scaledPreview.carbs_g}g
                      </AppText>
                      <AppText className="text-[11px] text-amber-400">Carbs</AppText>
                    </View>
                    <View className="items-center">
                      <AppText weight="bold" tabular className="text-lg text-white">
                        {scaledPreview.fat_g}g
                      </AppText>
                      <AppText className="text-[11px] text-rose-400">Grasas</AppText>
                    </View>
                  </View>
                ) : null}

                {pickerError ? (
                  <AppText className="text-xs text-rose-400">{pickerError}</AppText>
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
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
