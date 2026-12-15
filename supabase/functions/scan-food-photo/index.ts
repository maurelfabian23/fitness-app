import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_BASE64_LENGTH = 2_800_000;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
function getGeminiEndpoint(): string {
  const model = (Deno.env.get("GEMINI_MODEL") ?? "").trim() || DEFAULT_GEMINI_MODEL;
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

interface GeminiFoodItem {
  name?: unknown;
  estimated_grams?: unknown;
  kcal?: unknown;
  protein_g?: unknown;
  carbs_g?: unknown;
  fat_g?: unknown;
}

interface GeminiScanResponse {
  is_food?: unknown;
  meal_name?: unknown;
  confidence?: unknown;
  notes?: unknown;
  items?: unknown;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(max, Math.max(min, num)) * 10) / 10;
}

function cleanText(value: unknown, maxLen: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function buildPrompt(userContext: string): string {
  const basePrompt = [
    "Eres un nutricionista experto en visión por computadora.",
    "Analiza la imagen y determina si muestra comida o bebida apta para seguimiento nutricional.",
    "Si NO muestra comida o bebida (por ejemplo objetos, personas, paisajes, texto sin alimento), responde con is_food=false e items=[].",
    "Si SÍ muestra comida o bebida:",
    "1. Identifica cada alimento o componente visible por separado en `items` (o 1 ítem si es un alimento único), con su nombre natural en español.",
    "2. Estima el peso real de la porción visible en gramos (`estimated_grams`) y sus macronutrientes para esa porción (`kcal`, `protein_g`, `carbs_g`, `fat_g`).",
    "3. Da un `meal_name` corto y claro en español que resuma todo el plato.",
    "4. Indica `confidence` (`high`, `medium` o `low`) y una nota breve en `notes` (en español, máx. 200 caracteres) explicando cualquier supuesto de porción o preparación.",
    "Sé realista con aceites, salsas o acompañamientos visibles.",
  ].join("\n");

  if (!userContext) return basePrompt;
  return `${basePrompt}\n\nContexto adicional indicado por el usuario: "${userContext}"`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Método no permitido." }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return jsonResponse(
        { error: "Sesión no válida. Inicia sesión para escanear comidas." },
        401
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse(
        { error: "Configuración de autenticación incompleta en el servidor." },
        500
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse(
        { error: "Sesión expirada o inválida. Vuelve a iniciar sesión." },
        401
      );
    }

    const geminiApiKey = (Deno.env.get("GEMINI_API_KEY") ?? "").trim();
    if (!geminiApiKey) {
      return jsonResponse(
        {
          error:
            "El escáner IA aún no está configurado en el servidor (falta GEMINI_API_KEY).",
        },
        503
      );
    }

    let payload: Record<string, unknown>;
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: "Solicitud JSON inválida." }, 400);
    }

    const rawBase64 =
      typeof payload.imageBase64 === "string" ? payload.imageBase64.trim() : "";
    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");

    if (!cleanBase64) {
      return jsonResponse({ error: "Falta la imagen para analizar." }, 400);
    }

    if (cleanBase64.length > MAX_BASE64_LENGTH) {
      return jsonResponse(
        {
          error:
            "La imagen es demasiado pesada. Intenta con una foto más compacta.",
        },
        400
      );
    }

    const rawMime =
      typeof payload.mimeType === "string"
        ? payload.mimeType.trim().toLowerCase()
        : "image/jpeg";
    const mimeType = ALLOWED_MIME_TYPES.has(rawMime) ? rawMime : "image/jpeg";

    const userContext = cleanText(payload.userContext, 240, "");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25_000);

    let geminiResponse: Response;
    try {
      geminiResponse = await fetch(getGeminiEndpoint(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: cleanBase64,
                  },
                },
                {
                  text: buildPrompt(userContext),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                is_food: { type: "BOOLEAN" },
                meal_name: { type: "STRING" },
                confidence: {
                  type: "STRING",
                  enum: ["high", "medium", "low"],
                },
                notes: { type: "STRING" },
                items: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      name: { type: "STRING" },
                      estimated_grams: { type: "NUMBER" },
                      kcal: { type: "NUMBER" },
                      protein_g: { type: "NUMBER" },
                      carbs_g: { type: "NUMBER" },
                      fat_g: { type: "NUMBER" },
                    },
                    required: [
                      "name",
                      "estimated_grams",
                      "kcal",
                      "protein_g",
                      "carbs_g",
                      "fat_g",
                    ],
                  },
                },
              },
              required: [
                "is_food",
                "meal_name",
                "confidence",
                "notes",
                "items",
              ],
            },
          },
        }),
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!geminiResponse.ok) {
      const status = geminiResponse.status;
      const errBodyText = await geminiResponse.text().catch(() => "");
      console.error(
        `[scan-food-photo] Gemini error status=${status} body=${errBodyText.slice(0, 600)}`
      );

      if (status === 429) {
        return jsonResponse(
          {
            error:
              "El servicio de IA alcanzó el límite de cuota o velocidad. Intenta de nuevo en unos segundos.",
          },
          429
        );
      }
      if (
        status === 401 ||
        status === 403 ||
        errBodyText.includes("API_KEY_INVALID") ||
        errBodyText.toLowerCase().includes("api key not valid")
      ) {
        return jsonResponse(
          {
            error:
              "La clave GEMINI_API_KEY fue rechazada por Google. Verifica que sea una clave válida de Google AI Studio.",
          },
          502
        );
      }
      if (status === 404) {
        return jsonResponse(
          {
            error:
              "El modelo de Gemini configurado no está disponible (404).",
          },
          502
        );
      }
      return jsonResponse(
        {
          error: `No pudimos analizar la imagen con IA (error ${status}).`,
        },
        502
      );
    }

    const geminiJson = await geminiResponse.json();
    const textOutput =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    if (typeof textOutput !== "string" || !textOutput.trim()) {
      return jsonResponse(
        { error: "La IA no devolvió un análisis legible. Intenta con otra foto." },
        502
      );
    }

    let parsed: GeminiScanResponse;
    try {
      parsed = JSON.parse(textOutput) as GeminiScanResponse;
    } catch {
      return jsonResponse(
        { error: "No pudimos interpretar la respuesta de la IA." },
        502
      );
    }

    const rawItems = Array.isArray(parsed.items)
      ? (parsed.items as GeminiFoodItem[])
      : [];

    const sanitizedItems = rawItems
      .slice(0, 20)
      .map((item) => ({
        name: cleanText(item?.name, 120, ""),
        estimated_grams: clampNumber(item?.estimated_grams, 1, 5000, 100),
        kcal: clampNumber(item?.kcal, 0, 10000, 0),
        protein_g: clampNumber(item?.protein_g, 0, 1000, 0),
        carbs_g: clampNumber(item?.carbs_g, 0, 1000, 0),
        fat_g: clampNumber(item?.fat_g, 0, 1000, 0),
      }))
      .filter((item) => item.name.length > 0);

    if (parsed.is_food !== true || sanitizedItems.length === 0) {
      return jsonResponse(
        {
          error:
            "No reconocimos comida en esta foto. Intenta acercar el plato y usar buena iluminación.",
        },
        422
      );
    }

    const confidence =
      parsed.confidence === "high" ||
      parsed.confidence === "medium" ||
      parsed.confidence === "low"
        ? parsed.confidence
        : "medium";

    const mealName = cleanText(
      parsed.meal_name,
      120,
      sanitizedItems[0].name
    );
    const notes = cleanText(
      parsed.notes,
      240,
      "Estimación nutricional generada por IA según porción visual."
    );

    return jsonResponse({
      is_food: true,
      meal_name: mealName,
      confidence,
      notes,
      items: sanitizedItems,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return jsonResponse(
        { error: "El análisis tardó demasiado. Intenta de nuevo." },
        504
      );
    }
    return jsonResponse(
      { error: "Ocurrió un error inesperado al analizar la foto." },
      500
    );
  }
});
