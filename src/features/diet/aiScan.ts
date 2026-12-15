export type AiScanConfidence = 'high' | 'medium' | 'low';

export type ScanDestinationMode = 'daily' | 'meal' | 'plan';

export interface AiScannedFoodItem {
  name: string;
  estimated_grams: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface AiScanResult {
  is_food: boolean;
  meal_name: string;
  confidence: AiScanConfidence;
  notes: string;
  items: AiScannedFoodItem[];
}

export interface EditableScannedItem extends AiScannedFoodItem {
  localId: string;
  baseGrams: number;
  baseKcal: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
}

export interface ScannedItemsTotals {
  grams: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return roundOne(Math.min(max, Math.max(min, num)));
}

function cleanText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) return fallback;
  return normalized.slice(0, maxLen);
}

export function sanitizeAiScanResult(raw: unknown): AiScanResult {
  if (!raw || typeof raw !== 'object') {
    throw new Error('La respuesta de la IA llegó en un formato inválido.');
  }

  const record = raw as Record<string, unknown>;
  if (record.is_food !== true) {
    throw new Error(
      'No reconocimos comida en esta foto. Intenta con una foto más clara del plato.'
    );
  }

  const rawItems = Array.isArray(record.items) ? record.items : [];
  const items: AiScannedFoodItem[] = rawItems
    .slice(0, 20)
    .map((entry) => {
      const obj =
        entry && typeof entry === 'object'
          ? (entry as Record<string, unknown>)
          : {};
      return {
        name: cleanText(obj.name, 120, ''),
        estimated_grams: clamp(obj.estimated_grams, 1, 5000, 100),
        kcal: clamp(obj.kcal, 0, 10000, 0),
        protein_g: clamp(obj.protein_g, 0, 1000, 0),
        carbs_g: clamp(obj.carbs_g, 0, 1000, 0),
        fat_g: clamp(obj.fat_g, 0, 1000, 0),
      };
    })
    .filter((item) => item.name.length > 0);

  if (items.length === 0) {
    throw new Error(
      'No pudimos detectar alimentos en la imagen. Prueba acercando el plato.'
    );
  }

  const confidence: AiScanConfidence =
    record.confidence === 'high' ||
    record.confidence === 'medium' ||
    record.confidence === 'low'
      ? record.confidence
      : 'medium';

  return {
    is_food: true,
    meal_name: cleanText(record.meal_name, 120, items[0].name),
    confidence,
    notes: cleanText(
      record.notes,
      240,
      'Estimación nutricional generada por IA según porción visual.'
    ),
    items,
  };
}

export function toEditableScannedItems(
  items: AiScannedFoodItem[]
): EditableScannedItem[] {
  return items.map((item, idx) => {
    const safeGrams = clamp(item.estimated_grams, 1, 5000, 100);
    const safeKcal = clamp(item.kcal, 0, 10000, 0);
    const safeProtein = clamp(item.protein_g, 0, 1000, 0);
    const safeCarbs = clamp(item.carbs_g, 0, 1000, 0);
    const safeFat = clamp(item.fat_g, 0, 1000, 0);

    return {
      name: item.name,
      estimated_grams: safeGrams,
      kcal: safeKcal,
      protein_g: safeProtein,
      carbs_g: safeCarbs,
      fat_g: safeFat,
      localId: `ai-item-${idx}-${Date.now()}`,
      baseGrams: safeGrams,
      baseKcal: safeKcal,
      baseProtein: safeProtein,
      baseCarbs: safeCarbs,
      baseFat: safeFat,
    };
  });
}

export function scaleScannedItem(
  item: EditableScannedItem,
  nextGrams: number
): EditableScannedItem {
  const clampedGrams = clamp(nextGrams, 1, 5000, item.estimated_grams);
  const ratio = item.baseGrams > 0 ? clampedGrams / item.baseGrams : 1;

  return {
    ...item,
    estimated_grams: clampedGrams,
    kcal: clamp(item.baseKcal * ratio, 0, 10000, item.kcal),
    protein_g: clamp(item.baseProtein * ratio, 0, 1000, item.protein_g),
    carbs_g: clamp(item.baseCarbs * ratio, 0, 1000, item.carbs_g),
    fat_g: clamp(item.baseFat * ratio, 0, 1000, item.fat_g),
  };
}

export function applyPortionMultiplier(
  items: EditableScannedItem[],
  multiplier: number
): EditableScannedItem[] {
  const safeMult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;

  return items.map((item) => {
    const targetGrams = clamp(item.baseGrams * safeMult, 1, 5000, item.baseGrams);
    return scaleScannedItem(item, targetGrams);
  });
}

export function sumScannedItems(
  items: Pick<
    AiScannedFoodItem,
    'estimated_grams' | 'kcal' | 'protein_g' | 'carbs_g' | 'fat_g'
  >[]
): ScannedItemsTotals {
  return items.reduce<ScannedItemsTotals>(
    (acc, item) => ({
      grams: roundOne(acc.grams + (Number.isFinite(item.estimated_grams) ? item.estimated_grams : 0)),
      kcal: roundOne(acc.kcal + (Number.isFinite(item.kcal) ? item.kcal : 0)),
      protein_g: roundOne(acc.protein_g + (Number.isFinite(item.protein_g) ? item.protein_g : 0)),
      carbs_g: roundOne(acc.carbs_g + (Number.isFinite(item.carbs_g) ? item.carbs_g : 0)),
      fat_g: roundOne(acc.fat_g + (Number.isFinite(item.fat_g) ? item.fat_g : 0)),
    }),
    { grams: 0, kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  );
}
