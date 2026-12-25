import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Camera,
  Check,
  Edit3,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import {
  type AiScanConfidence,
  type AiScanResult,
  applyPortionMultiplier,
  type EditableScannedItem,
  scaleScannedItem,
  type ScanDestinationMode,
  sumScannedItems,
  toEditableScannedItems,
} from '@/src/features/diet/aiScan';
import {
  useAnalyzeFoodPhoto,
  useSaveScannedMeal,
} from '@/src/features/diet/aiScanHooks';
import { toLocalISODate } from '@/src/features/diet/nutrition';
import { useDietPlans } from '@/src/features/diet/plansHooks';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from '@/src/features/diet/types';
import {
  hapticLight,
  hapticMedium,
  hapticSelection,
  hapticSuccess,
} from '@/src/lib/haptics';
import type { MealType } from '@/src/types/database';

const PORTION_MULTIPLIERS = [0.5, 1, 1.5, 2] as const;

const CONFIDENCE_BADGE: Record<
  AiScanConfidence,
  { label: string; containerClass: string; textClass: string }
> = {
  high: {
    label: 'Confianza alta',
    containerClass: 'border-lime-accent/30 bg-lime-accent/15',
    textClass: 'text-accent-fg',
  },
  medium: {
    label: 'Confianza media',
    containerClass: 'border-amber-500/30 bg-amber-500/15',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  low: {
    label: 'Confianza baja',
    containerClass: 'border-rose-500/30 bg-rose-500/15',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
};

function normalizeMealType(raw?: string): MealType {
  if (
    raw === 'breakfast' ||
    raw === 'lunch' ||
    raw === 'snack' ||
    raw === 'dinner'
  ) {
    return raw;
  }
  return 'lunch';
}

function normalizeMode(raw?: string): ScanDestinationMode {
  if (raw === 'daily' || raw === 'meal' || raw === 'plan') {
    return raw;
  }
  return 'daily';
}

function parsePositiveNum(raw: string): number {
  const num = Number(raw.replace(',', '.'));
  return Number.isFinite(num) ? num : NaN;
}

export default function ScanFoodScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    date?: string;
    mealType?: string;
    initialMode?: string;
    planId?: string;
  }>();

  const logDate =
    typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : toLocalISODate();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [userContext, setUserContext] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<AiScanResult | null>(null);

  // Editable review state
  const [mealName, setMealName] = useState('');
  const [mealDescription, setMealDescription] = useState('');
  const [items, setItems] = useState<EditableScannedItem[]>([]);
  const [activeMultiplier, setActiveMultiplier] = useState<number>(1);

  // Destination state
  const [mode, setMode] = useState<ScanDestinationMode>(() =>
    normalizeMode(typeof params.initialMode === 'string' ? params.initialMode : undefined)
  );
  const [mealType, setMealType] = useState<MealType>(() =>
    normalizeMealType(typeof params.mealType === 'string' ? params.mealType : undefined)
  );
  const [isCompleted, setIsCompleted] = useState(true);
  const [alsoSaveCustomMeal, setAlsoSaveCustomMeal] = useState(false);

  const dietPlansQuery = useDietPlans();
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    typeof params.planId === 'string' ? params.planId : ''
  );
  const [createNewPlan, setCreateNewPlan] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  // Item editor modal state
  const [editingItem, setEditingItem] = useState<EditableScannedItem | null>(null);
  const [isAddingManual, setIsAddingManual] = useState(false);
  const [draftItemName, setDraftItemName] = useState('');
  const [draftGrams, setDraftGrams] = useState('');
  const [draftKcal, setDraftKcal] = useState('');
  const [draftProtein, setDraftProtein] = useState('');
  const [draftCarbs, setDraftCarbs] = useState('');
  const [draftFat, setDraftFat] = useState('');
  const [itemEditError, setItemEditError] = useState<string | null>(null);

  const analyzeMutation = useAnalyzeFoodPhoto();
  const saveMutation = useSaveScannedMeal();

  const totals = useMemo(() => sumScannedItems(items), [items]);
  const plansList = useMemo(() => dietPlansQuery.data ?? [], [dietPlansQuery.data]);
  const effectivePlanId = selectedPlanId || plansList[0]?.id || '';

  const pickImage = async (source: 'camera' | 'library') => {
    setScanError(null);
    setSaveError(null);

    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setScanError(
            'Necesitamos permiso de cámara para tomar fotos de tus comidas.'
          );
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.85,
        });
        if (res.canceled || !res.assets?.[0]?.uri) return;
        hapticLight();
        setImageUri(res.assets[0].uri);
        setScanResult(null);
        return;
      }

      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setScanError(
          'Necesitamos permiso de galería para elegir fotos de tus comidas.'
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      hapticLight();
      setImageUri(res.assets[0].uri);
      setScanResult(null);
    } catch {
      setScanError('No pudimos abrir la cámara o galería. Intenta de nuevo.');
    }
  };

  const handleAnalyze = async () => {
    if (!imageUri) return;
    setScanError(null);
    setSaveError(null);

    try {
      const result = await analyzeMutation.mutateAsync({
        imageUri,
        userContext,
      });
      hapticSuccess();
      setScanResult(result);
      setMealName(result.meal_name);
      setMealDescription('');
      setItems(toEditableScannedItems(result.items));
      setActiveMultiplier(1);
    } catch (err) {
      hapticMedium();
      setScanError(
        err instanceof Error
          ? err.message
          : 'No pudimos analizar la foto en este momento.'
      );
    }
  };

  const handleApplyMultiplier = (multiplier: number) => {
    hapticSelection();
    setActiveMultiplier(multiplier);
    setItems((prev) => applyPortionMultiplier(prev, multiplier));
  };

  const handleDeleteItem = (localId: string) => {
    hapticLight();
    setItems((prev) => prev.filter((item) => item.localId !== localId));
  };

  const openEditItemModal = (item: EditableScannedItem) => {
    setIsAddingManual(false);
    setEditingItem(item);
    setDraftItemName(item.name);
    setDraftGrams(String(item.estimated_grams));
    setDraftKcal(String(item.kcal));
    setDraftProtein(String(item.protein_g));
    setDraftCarbs(String(item.carbs_g));
    setDraftFat(String(item.fat_g));
    setItemEditError(null);
  };

  const openAddManualModal = () => {
    setIsAddingManual(true);
    setEditingItem(null);
    setDraftItemName('');
    setDraftGrams('100');
    setDraftKcal('150');
    setDraftProtein('10');
    setDraftCarbs('15');
    setDraftFat('5');
    setItemEditError(null);
  };

  const handleDraftGramsChange = (text: string) => {
    setDraftGrams(text);
    if (!editingItem || isAddingManual) return;
    const parsed = parsePositiveNum(text);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const scaled = scaleScannedItem(editingItem, parsed);
    setDraftKcal(String(scaled.kcal));
    setDraftProtein(String(scaled.protein_g));
    setDraftCarbs(String(scaled.carbs_g));
    setDraftFat(String(scaled.fat_g));
  };

  const handleConfirmItemModal = () => {
    setItemEditError(null);
    const trimmedName = draftItemName.trim();
    const grams = parsePositiveNum(draftGrams);
    const kcal = parsePositiveNum(draftKcal);
    const protein = parsePositiveNum(draftProtein);
    const carbs = parsePositiveNum(draftCarbs);
    const fat = parsePositiveNum(draftFat);

    if (!trimmedName) {
      setItemEditError('Ingresa el nombre del alimento.');
      return;
    }
    if (!Number.isFinite(grams) || grams <= 0 || grams > 5000) {
      setItemEditError('Los gramos deben estar entre 1 y 5000.');
      return;
    }
    if (
      !Number.isFinite(kcal) ||
      kcal < 0 ||
      !Number.isFinite(protein) ||
      protein < 0 ||
      !Number.isFinite(carbs) ||
      carbs < 0 ||
      !Number.isFinite(fat) ||
      fat < 0
    ) {
      setItemEditError('Revisa que calorías y macros sean números válidos (≥ 0).');
      return;
    }

    if (isAddingManual) {
      const created: EditableScannedItem = {
        localId: `manual-${Date.now()}`,
        name: trimmedName.slice(0, 120),
        estimated_grams: Math.round(grams * 10) / 10,
        kcal: Math.round(kcal * 10) / 10,
        protein_g: Math.round(protein * 10) / 10,
        carbs_g: Math.round(carbs * 10) / 10,
        fat_g: Math.round(fat * 10) / 10,
        baseGrams: Math.round(grams * 10) / 10,
        baseKcal: Math.round(kcal * 10) / 10,
        baseProtein: Math.round(protein * 10) / 10,
        baseCarbs: Math.round(carbs * 10) / 10,
        baseFat: Math.round(fat * 10) / 10,
      };
      setItems((prev) => [...prev, created]);
      setIsAddingManual(false);
      hapticSuccess();
      return;
    }

    if (!editingItem) return;
    setItems((prev) =>
      prev.map((it) =>
        it.localId === editingItem.localId
          ? {
              ...it,
              name: trimmedName.slice(0, 120),
              estimated_grams: Math.round(grams * 10) / 10,
              kcal: Math.round(kcal * 10) / 10,
              protein_g: Math.round(protein * 10) / 10,
              carbs_g: Math.round(carbs * 10) / 10,
              fat_g: Math.round(fat * 10) / 10,
              baseGrams: Math.round(grams * 10) / 10,
              baseKcal: Math.round(kcal * 10) / 10,
              baseProtein: Math.round(protein * 10) / 10,
              baseCarbs: Math.round(carbs * 10) / 10,
              baseFat: Math.round(fat * 10) / 10,
            }
          : it
      )
    );
    setEditingItem(null);
    hapticSuccess();
  };

  const handleSave = async () => {
    setSaveError(null);
    if (!mealName.trim()) {
      setSaveError('Ingresa un nombre para esta comida.');
      return;
    }
    if (items.length === 0) {
      setSaveError('Necesitas al menos un alimento en la lista para guardar.');
      return;
    }
    if (mode === 'plan') {
      if (createNewPlan && !newPlanName.trim()) {
        setSaveError('Escribe un nombre para el nuevo plan de dieta.');
        return;
      }
      if (!createNewPlan && !effectivePlanId) {
        setSaveError('Crea un nuevo plan o selecciona uno existente.');
        return;
      }
    }

    try {
      await saveMutation.mutateAsync({
        mode,
        mealName,
        mealDescription: mealDescription.trim() || null,
        items,
        logDate,
        mealType,
        isCompleted,
        alsoSaveCustomMeal: mode === 'daily' && alsoSaveCustomMeal,
        dietPlanId: mode === 'plan' && !createNewPlan ? effectivePlanId : null,
        newPlanName: mode === 'plan' && createNewPlan ? newPlanName.trim() : null,
      });
      hapticSuccess();
      router.back();
    } catch (err) {
      hapticMedium();
      setSaveError(
        err instanceof Error ? err.message : 'No pudimos guardar el escaneo.'
      );
    }
  };

  const saveCtaTitle =
    mode === 'daily'
      ? isCompleted
        ? 'Registrar como consumido'
        : 'Guardar como por consumir'
      : mode === 'meal'
      ? 'Guardar plato frecuente'
      : 'Agregar al plan de dieta';

  const confidenceMeta = scanResult
    ? CONFIDENCE_BADGE[scanResult.confidence]
    : null;

  return (
    <Screen keyboardAvoiding animateEntrance contentClassName="pb-12">
      {/* Header */}
      <View className="mb-5 flex-row items-center justify-between">
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </ScalePressable>
        <View className="flex-1 items-center px-3">
          <View className="flex-row items-center gap-1.5">
            <Camera size={16} color={colors.accentFg} />
            <AppText weight="bold" className="text-lg text-text-primary">
              Escáner IA
            </AppText>
          </View>
          <AppText tabular className="text-xs text-text-secondary">
            {mode === 'daily' ? logDate : 'Análisis nutricional por foto'}
          </AppText>
        </View>
        <View className="h-11 w-11" />
      </View>

      {/* Stage 1: No image selected yet */}
      {!imageUri ? (
        <View className="gap-4">
          <Card variant="accent" className="gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-lime-accent/15">
              <Camera size={24} color={colors.accentFg} />
            </View>
            <AppText weight="extrabold" className="text-xl text-text-primary">
              Escanea tu comida en segundos
            </AppText>
            <AppText className="text-sm leading-5 text-text-secondary">
              Toma una foto de tu plato para estimar calorías, proteína,
              carbohidratos y grasas. Podrás ajustar los gramos antes de guardar.
            </AppText>
          </Card>

          <View className="flex-row gap-3">
            <ScalePressable
              containerClassName="flex-1"
              onPress={() => pickImage('camera')}
              className="items-center justify-center gap-2.5 rounded-3xl border border-lime-accent/40 bg-lime-accent p-5 active:bg-lime-pressed"
            >
              <Camera size={26} color={colors.onAccent} />
              <AppText weight="bold" className="text-sm text-on-accent">
                Tomar foto
              </AppText>
            </ScalePressable>

            <ScalePressable
              containerClassName="flex-1"
              onPress={() => pickImage('library')}
              className="items-center justify-center gap-2.5 rounded-3xl border border-border-subtle bg-surface p-5 active:bg-surface-elevated"
            >
              <ImageIcon size={26} color={colors.textPrimary} />
              <AppText weight="bold" className="text-sm text-text-primary">
                Elegir de galería
              </AppText>
            </ScalePressable>
          </View>

          {scanError ? (
            <Card className="border-rose-500/40 bg-rose-500/10">
              <AppText className="text-xs text-rose-600 dark:text-rose-400">
                {scanError}
              </AppText>
            </Card>
          ) : null}

          <Card className="gap-2">
            <AppText weight="bold" className="text-sm text-text-primary">
              Consejos para una mejor estimación
            </AppText>
            <AppText className="text-xs leading-5 text-text-secondary">
              • Enfoca todo el plato desde arriba o en ángulo de 45°.{'\n'}
              • Evita sombras fuertes y agrega detalles extra si hay salsas o aceites.{'\n'}
              • La foto no se guarda en la nube: solo procesamos los nutrientes.
            </AppText>
          </Card>
        </View>
      ) : null}

      {/* Stage 2: Preview + Context before analysis */}
      {imageUri && !scanResult ? (
        <View className="gap-4">
          <Card className="gap-4">
            <View className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated">
              <Image
                source={{ uri: imageUri }}
                alt="Vista previa de la comida seleccionada"
                accessibilityLabel="Vista previa de la comida seleccionada"
                className="h-60 w-full"
                resizeMode="cover"
              />
            </View>

            <View className="flex-row gap-2.5">
              <Button
                className="flex-1"
                variant="secondary"
                title="Tomar otra"
                onPress={() => pickImage('camera')}
                disabled={analyzeMutation.isPending}
              />
              <Button
                className="flex-1"
                variant="outline"
                title="Galería"
                onPress={() => pickImage('library')}
                disabled={analyzeMutation.isPending}
              />
            </View>
          </Card>

          <Card className="gap-3">
            <Input
              label="Detalle extra para la IA (opcional)"
              value={userContext}
              onChangeText={setUserContext}
              placeholder="Ej. con 1 cda de aceite de oliva, leche descremada..."
              maxLength={240}
              editable={!analyzeMutation.isPending}
            />

            {scanError ? (
              <View className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5">
                <AppText className="text-xs text-rose-600 dark:text-rose-400">
                  {scanError}
                </AppText>
              </View>
            ) : null}

            <Button
              title={
                analyzeMutation.isPending
                  ? 'Analizando tu plato...'
                  : 'Analizar con IA'
              }
              loading={analyzeMutation.isPending}
              onPress={handleAnalyze}
            />
          </Card>
        </View>
      ) : null}

      {/* Stage 3: Review, Edit & Save */}
      {imageUri && scanResult ? (
        <View className="gap-4">
          {/* Top summary Bento card */}
          <Card variant="accent" className="gap-3.5">
            <View className="flex-row items-center gap-3">
              <Image
                source={{ uri: imageUri }}
                alt="Miniatura de la comida escaneada"
                accessibilityLabel="Miniatura de la comida escaneada"
                className="h-16 w-16 rounded-2xl border border-border-subtle"
                resizeMode="cover"
              />
              <View className="flex-1">
                <View className="flex-row items-center justify-between gap-2">
                  {confidenceMeta ? (
                    <View
                      className={`rounded-full border px-2.5 py-0.5 ${confidenceMeta.containerClass}`}
                    >
                      <AppText
                        weight="semibold"
                        className={`text-[11px] ${confidenceMeta.textClass}`}
                      >
                        {confidenceMeta.label}
                      </AppText>
                    </View>
                  ) : null}

                  <Pressable
                    onPress={() => {
                      setScanResult(null);
                      setScanError(null);
                    }}
                    className="rounded-full bg-surface-elevated px-2.5 py-1"
                  >
                    <AppText weight="semibold" className="text-[11px] text-text-secondary">
                      Cambiar foto
                    </AppText>
                  </Pressable>
                </View>

                <AppText className="mt-1.5 text-xs text-text-secondary">
                  {scanResult.notes}
                </AppText>
              </View>
            </View>

            <Input
              label="Nombre del plato"
              value={mealName}
              onChangeText={setMealName}
              placeholder="Ej. Pollo a la plancha con arroz"
            />

            {/* Totals Row */}
            <View className="flex-row justify-between rounded-2xl border border-border-subtle bg-obsidian/70 px-4 py-3">
              <View>
                <AppText weight="extrabold" tabular className="text-2xl text-accent-fg">
                  {Math.round(totals.kcal)}
                </AppText>
                <AppText className="text-[11px] text-text-secondary">kcal</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-sky-600 dark:text-sky-400">
                  {totals.protein_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Proteína</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-amber-600 dark:text-amber-400">
                  {totals.carbs_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Carbs</AppText>
              </View>
              <View className="items-end">
                <AppText weight="bold" tabular className="text-lg text-rose-600 dark:text-rose-400">
                  {totals.fat_g}g
                </AppText>
                <AppText className="text-[11px] text-text-secondary">Grasas</AppText>
              </View>
            </View>

            {/* Portion multiplier */}
            <View>
              <AppText weight="medium" className="mb-2 text-xs text-text-secondary">
                Ajustar porción global
              </AppText>
              <View className="flex-row gap-2">
                {PORTION_MULTIPLIERS.map((mult) => {
                  const active = activeMultiplier === mult;
                  return (
                    <Pressable
                      key={mult}
                      onPress={() => handleApplyMultiplier(mult)}
                      className={`flex-1 items-center rounded-full border py-2 ${
                        active
                          ? 'border-lime-accent bg-lime-accent'
                          : 'border-border-subtle bg-surface-elevated'
                      }`}
                    >
                      <AppText
                        weight="bold"
                        tabular
                        className={`text-xs ${
                          active ? 'text-on-accent' : 'text-text-secondary'
                        }`}
                      >
                        {mult}x
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Card>

          {/* Breakdown list */}
          <Card className="gap-3">
            <View className="flex-row items-center justify-between">
              <View>
                <AppText weight="bold" className="text-base text-text-primary">
                  Alimentos detectados ({items.length})
                </AppText>
                <AppText className="text-xs text-text-secondary">
                  Toca cualquier alimento para ajustar gramos o macros
                </AppText>
              </View>
              <ScalePressable
                onPress={openAddManualModal}
                className="flex-row items-center gap-1 rounded-full bg-surface-elevated px-3 py-1.5"
              >
                <Plus size={14} color={colors.accentFg} />
                <AppText weight="semibold" className="text-xs text-accent-fg">
                  Añadir
                </AppText>
              </ScalePressable>
            </View>

            {items.length === 0 ? (
              <View className="items-center rounded-2xl border border-dashed border-border-subtle py-6">
                <AppText className="text-xs text-text-secondary">
                  No hay alimentos en la lista. Agrega uno manualmente o vuelve a escanear.
                </AppText>
              </View>
            ) : (
              <View className="gap-2.5">
                {items.map((item) => (
                  <View
                    key={item.localId}
                    className="flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-3.5"
                  >
                    <Pressable
                      onPress={() => openEditItemModal(item)}
                      className="flex-1 pr-3"
                    >
                      <View className="flex-row items-center gap-1.5">
                        <AppText
                          weight="semibold"
                          className="text-sm text-text-primary"
                          numberOfLines={1}
                        >
                          {item.name}
                        </AppText>
                        <Edit3 size={12} color={colors.textSecondary} />
                      </View>
                      <View className="mt-1 flex-row flex-wrap gap-x-2">
                        <AppText tabular className="text-xs text-text-secondary">
                          {item.estimated_grams}g
                        </AppText>
                        <AppText weight="semibold" tabular className="text-xs text-text-primary">
                          {Math.round(item.kcal)} kcal
                        </AppText>
                        <AppText tabular className="text-xs text-text-secondary">
                          P {item.protein_g}g
                        </AppText>
                        <AppText tabular className="text-xs text-text-secondary">
                          C {item.carbs_g}g
                        </AppText>
                        <AppText tabular className="text-xs text-text-secondary">
                          G {item.fat_g}g
                        </AppText>
                      </View>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar ${item.name}`}
                      hitSlop={8}
                      onPress={() => handleDeleteItem(item.localId)}
                      className="h-9 w-9 items-center justify-center rounded-full active:bg-rose-500/15"
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </Card>

          {/* Save Destination Card */}
          <Card className="gap-4">
            <AppText weight="bold" className="text-base text-text-primary">
              ¿Dónde quieres guardarlo?
            </AppText>

            <View className="flex-row gap-2">
              {(
                [
                  { key: 'daily', label: 'En mi día' },
                  { key: 'meal', label: 'Plato frecuente' },
                  { key: 'plan', label: 'Plan de dieta' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => {
                      hapticSelection();
                      setMode(tab.key);
                      setSaveError(null);
                    }}
                    className={`flex-1 items-center rounded-full border py-2.5 ${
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
                  </Pressable>
                );
              })}
            </View>

            {/* MealType selector for daily and plan */}
            {mode === 'daily' || mode === 'plan' ? (
              <View>
                <AppText weight="medium" className="mb-2 text-xs text-text-secondary">
                  Horario de comida
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerClassName="gap-2"
                >
                  {MEAL_TYPE_ORDER.map((mt) => {
                    const active = mealType === mt;
                    return (
                      <Pressable
                        key={mt}
                        onPress={() => {
                          hapticSelection();
                          setMealType(mt);
                        }}
                        className={`rounded-full border px-4 py-2 ${
                          active
                            ? 'border-lime-accent bg-lime-accent/15'
                            : 'border-border-subtle bg-surface-elevated'
                        }`}
                      >
                        <AppText
                          weight="semibold"
                          className={`text-xs ${
                            active ? 'text-accent-fg' : 'text-text-secondary'
                          }`}
                        >
                          {MEAL_TYPE_LABELS[mt]}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Daily options */}
            {mode === 'daily' ? (
              <View className="gap-3">
                <View>
                  <AppText weight="medium" className="mb-2 text-xs text-text-secondary">
                    Estado del registro
                  </AppText>
                  <View className="flex-row gap-2.5">
                    <Pressable
                      onPress={() => {
                        hapticSelection();
                        setIsCompleted(true);
                      }}
                      className={`flex-1 items-center rounded-2xl border py-3 ${
                        isCompleted
                          ? 'border-lime-accent bg-lime-accent/15'
                          : 'border-border-subtle bg-surface-elevated'
                      }`}
                    >
                      <AppText
                        weight="bold"
                        className={`text-xs ${
                          isCompleted ? 'text-accent-fg' : 'text-text-secondary'
                        }`}
                      >
                        Ya lo consumí
                      </AppText>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        hapticSelection();
                        setIsCompleted(false);
                      }}
                      className={`flex-1 items-center rounded-2xl border py-3 ${
                        !isCompleted
                          ? 'border-lime-accent bg-lime-accent/15'
                          : 'border-border-subtle bg-surface-elevated'
                      }`}
                    >
                      <AppText
                        weight="bold"
                        className={`text-xs ${
                          !isCompleted ? 'text-accent-fg' : 'text-text-secondary'
                        }`}
                      >
                        Lo voy a consumir
                      </AppText>
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    hapticSelection();
                    setAlsoSaveCustomMeal((prev) => !prev);
                  }}
                  className="flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface-elevated px-4 py-3"
                >
                  <View className="flex-1 pr-3">
                    <AppText weight="semibold" className="text-xs text-text-primary">
                      Guardar también como plato frecuente
                    </AppText>
                    <AppText className="mt-0.5 text-[11px] text-text-secondary">
                      Para reutilizarlo con un toque en próximos días
                    </AppText>
                  </View>
                  <View
                    className={`h-6 w-6 items-center justify-center rounded-full border ${
                      alsoSaveCustomMeal
                        ? 'border-lime-accent bg-lime-accent'
                        : 'border-border-subtle bg-surface'
                    }`}
                  >
                    {alsoSaveCustomMeal ? (
                      <Check size={14} color={colors.onAccent} strokeWidth={3} />
                    ) : null}
                  </View>
                </Pressable>
              </View>
            ) : null}

            {/* Custom meal options */}
            {mode === 'meal' ? (
              <Input
                label="Descripción del plato (opcional)"
                value={mealDescription}
                onChangeText={setMealDescription}
                placeholder="Ej. Almuerzo alto en proteína"
                maxLength={240}
              />
            ) : null}

            {/* Diet plan options */}
            {mode === 'plan' ? (
              <View className="gap-3">
                <View className="flex-row items-center justify-between">
                  <AppText weight="medium" className="text-xs text-text-secondary">
                    Plan de destino
                  </AppText>
                  <Pressable
                    onPress={() => {
                      hapticSelection();
                      setCreateNewPlan((prev) => !prev);
                    }}
                    className="rounded-full bg-surface-elevated px-3 py-1"
                  >
                    <AppText weight="semibold" className="text-[11px] text-accent-fg">
                      {createNewPlan ? 'Elegir plan existente' : '+ Nuevo plan'}
                    </AppText>
                  </Pressable>
                </View>

                {createNewPlan || plansList.length === 0 ? (
                  <Input
                    label="Nombre del nuevo plan"
                    value={newPlanName}
                    onChangeText={setNewPlanName}
                    placeholder="Ej. Definición 2100 kcal"
                  />
                ) : (
                  <View className="gap-2">
                    {plansList.map((plan) => {
                      const selected = effectivePlanId === plan.id;
                      return (
                        <Pressable
                          key={plan.id}
                          onPress={() => {
                            hapticSelection();
                            setSelectedPlanId(plan.id);
                          }}
                          className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${
                            selected
                              ? 'border-lime-accent bg-lime-accent/10'
                              : 'border-border-subtle bg-surface-elevated'
                          }`}
                        >
                          <View className="flex-1 pr-2">
                            <AppText weight="semibold" className="text-sm text-text-primary">
                              {plan.name}
                            </AppText>
                            <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                              {Math.round(plan.totals.kcal)} kcal · {plan.items.length}{' '}
                              {plan.items.length === 1 ? 'elemento' : 'elementos'}
                            </AppText>
                          </View>
                          {selected ? (
                            <Check size={16} color={colors.accentFg} strokeWidth={2.5} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {saveError ? (
              <View className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5">
                <AppText className="text-xs text-rose-600 dark:text-rose-400">
                  {saveError}
                </AppText>
              </View>
            ) : null}

            <Button
              title={saveCtaTitle}
              loading={saveMutation.isPending}
              onPress={handleSave}
            />
          </Card>
        </View>
      ) : null}

      {/* Edit / Add item modal */}
      <BentoModal
        visible={Boolean(editingItem) || isAddingManual}
        onClose={() => {
          setEditingItem(null);
          setIsAddingManual(false);
        }}
      >
        <View className="mb-4 flex-row items-center justify-between">
          <AppText weight="bold" className="text-lg text-text-primary">
            {isAddingManual ? 'Añadir alimento' : 'Ajustar alimento'}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar editor de alimento"
            hitSlop={8}
            onPress={() => {
              setEditingItem(null);
              setIsAddingManual(false);
            }}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View className="gap-3">
          <Input
            label="Nombre"
            value={draftItemName}
            onChangeText={setDraftItemName}
            placeholder="Ej. Arroz blanco cocido"
          />

          <Input
            label="Cantidad (g)"
            value={draftGrams}
            onChangeText={handleDraftGramsChange}
            keyboardType="decimal-pad"
            tabular
          />

          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Input
                label="Calorías"
                value={draftKcal}
                onChangeText={setDraftKcal}
                keyboardType="decimal-pad"
                tabular
              />
            </View>
            <View className="flex-1">
              <Input
                label="Proteína (g)"
                value={draftProtein}
                onChangeText={setDraftProtein}
                keyboardType="decimal-pad"
                tabular
              />
            </View>
          </View>

          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Input
                label="Carbos (g)"
                value={draftCarbs}
                onChangeText={setDraftCarbs}
                keyboardType="decimal-pad"
                tabular
              />
            </View>
            <View className="flex-1">
              <Input
                label="Grasas (g)"
                value={draftFat}
                onChangeText={setDraftFat}
                keyboardType="decimal-pad"
                tabular
              />
            </View>
          </View>

          {itemEditError ? (
            <AppText className="text-xs text-rose-600 dark:text-rose-400">
              {itemEditError}
            </AppText>
          ) : null}

          <Button
            title={isAddingManual ? 'Agregar alimento' : 'Aplicar cambios'}
            onPress={handleConfirmItemModal}
          />
        </View>
      </BentoModal>
    </Screen>
  );
}
