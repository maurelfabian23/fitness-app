export interface ExternalFoodCandidate {
  external_id: string;
  name: string;
  brand: string | null;
  serving_size_g: number;
  serving_label: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  source: 'open_food_facts';
}

interface RawOffProduct {
  code?: unknown;
  product_name?: unknown;
  product_name_es?: unknown;
  brands?: unknown;
  nutriments?: Record<string, unknown>;
}

interface RawOffResponse {
  products?: RawOffProduct[];
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function parseClampedNumber(value: unknown, max: number): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(Math.min(max, num) * 10) / 10;
}

/**
 * Queries Open Food Facts public search API and returns sanitized,
 * per-100g nutrition candidates safe for display and logging.
 */
export async function searchOpenFoodFacts(
  query: string
): Promise<ExternalFoodCandidate[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const params = new URLSearchParams({
      search_terms: trimmed.slice(0, 80),
      search_simple: '1',
      action: 'process',
      json: '1',
      page_size: '20',
      fields: 'code,product_name,product_name_es,brands,nutriments',
    });

    const response = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`,
      {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'FitnessApp/1.0 (Expo Mobile)',
        },
      }
    );

    if (!response.ok) {
      throw new Error('No se pudo consultar Open Food Facts en este momento.');
    }

    const payload = (await response.json()) as RawOffResponse;
    const products = Array.isArray(payload.products) ? payload.products : [];

    const results: ExternalFoodCandidate[] = [];
    const seen = new Set<string>();

    for (const item of products) {
      const code = sanitizeText(item.code, 64);
      const name =
        sanitizeText(item.product_name_es, 120) || sanitizeText(item.product_name, 120);
      if (!code || !name || seen.has(code)) continue;

      const nutriments = item.nutriments ?? {};
      const kcalDirect = parseClampedNumber(nutriments['energy-kcal_100g'], 1200);
      const kjFallback = parseClampedNumber(nutriments['energy-kj_100g'], 5000);
      const kcal =
        kcalDirect !== null
          ? kcalDirect
          : kjFallback !== null
            ? Math.round((kjFallback / 4.184) * 10) / 10
            : null;

      if (kcal === null) continue;

      const protein = parseClampedNumber(nutriments.proteins_100g, 100) ?? 0;
      const carbs = parseClampedNumber(nutriments.carbohydrates_100g, 100) ?? 0;
      const fat = parseClampedNumber(nutriments.fat_100g, 100) ?? 0;
      const brand = sanitizeText(item.brands, 80) || null;

      seen.add(code);
      results.push({
        external_id: code,
        name,
        brand,
        serving_size_g: 100,
        serving_label: '100g',
        kcal,
        protein_g: protein,
        carbs_g: carbs,
        fat_g: fat,
        source: 'open_food_facts',
      });
    }

    return results;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('La búsqueda en Open Food Facts tardó demasiado. Intenta de nuevo.');
    }
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Error de conexión al buscar alimentos.');
  } finally {
    clearTimeout(timeout);
  }
}
