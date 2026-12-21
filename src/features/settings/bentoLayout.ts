import type {
  CardSpan,
  DashboardCardConfig,
  DashboardLayouts,
  DashboardScreenKey,
  LayoutPresetId,
} from '@/src/features/settings/types';

export interface DashboardCardMeta {
  id: string;
  title: string;
  description: string;
  allowedSpans: CardSpan[];
  defaultSpan: CardSpan;
  defaultVisible: boolean;
}

export const TODAY_CARDS: DashboardCardMeta[] = [
  {
    id: 'daily_activity',
    title: 'Actividad diaria',
    description: 'Anillos de calorías, proteína e hidratación',
    allowedSpans: ['full'],
    defaultSpan: 'full',
    defaultVisible: true,
  },
  {
    id: 'calories',
    title: 'Calorías disponibles',
    description: 'Resumen de calorías restantes u objetivo',
    allowedSpans: ['half', 'full'],
    defaultSpan: 'half',
    defaultVisible: true,
  },
  {
    id: 'hydration',
    title: 'Hidratación',
    description: 'Registro rápido de agua (+250 / +500 ml)',
    allowedSpans: ['half', 'full'],
    defaultSpan: 'half',
    defaultVisible: true,
  },
  {
    id: 'macros',
    title: 'Macronutrientes',
    description: 'Barras de proteína, carbohidratos y grasas',
    allowedSpans: ['full', 'half'],
    defaultSpan: 'full',
    defaultVisible: true,
  },
  {
    id: 'meals',
    title: 'Comidas del día',
    description: 'Desayuno, almuerzo, snack y cena',
    allowedSpans: ['full'],
    defaultSpan: 'full',
    defaultVisible: true,
  },
];

export const PROGRESS_CARDS: DashboardCardMeta[] = [
  {
    id: 'current_weight',
    title: 'Peso actual',
    description: 'Último registro y cambio en el rango',
    allowedSpans: ['half', 'full'],
    defaultSpan: 'half',
    defaultVisible: true,
  },
  {
    id: 'daily_goal',
    title: 'Meta diaria',
    description: 'Objetivo de calorías y promedio semanal',
    allowedSpans: ['half', 'full'],
    defaultSpan: 'half',
    defaultVisible: true,
  },
  {
    id: 'weight_chart',
    title: 'Evolución de peso',
    description: 'Gráfica de tendencia e historial reciente',
    allowedSpans: ['full'],
    defaultSpan: 'full',
    defaultVisible: true,
  },
  {
    id: 'consistency_calendar',
    title: 'Constancia mensual',
    description: 'Calendario de puntos de los últimos 3 meses',
    allowedSpans: ['full'],
    defaultSpan: 'full',
    defaultVisible: true,
  },
  {
    id: 'weekly_summary',
    title: 'Resumen semanal',
    description: 'Barras de adherencia calórica de Lun a Dom',
    allowedSpans: ['full'],
    defaultSpan: 'full',
    defaultVisible: true,
  },
];

export const CARD_REGISTRY: Record<DashboardScreenKey, DashboardCardMeta[]> = {
  today: TODAY_CARDS,
  progress: PROGRESS_CARDS,
};

export function getCardMeta(
  screen: DashboardScreenKey,
  id: string
): DashboardCardMeta | undefined {
  return CARD_REGISTRY[screen].find((c) => c.id === id);
}

export const DEFAULT_LAYOUTS: DashboardLayouts = {
  today: TODAY_CARDS.map((c) => ({
    id: c.id,
    visible: c.defaultVisible,
    span: c.defaultSpan,
  })),
  progress: PROGRESS_CARDS.map((c) => ({
    id: c.id,
    visible: c.defaultVisible,
    span: c.defaultSpan,
  })),
};

export const LAYOUT_PRESETS: Record<
  LayoutPresetId,
  {
    label: string;
    description: string;
    layouts: DashboardLayouts;
  }
> = {
  standard: {
    label: 'Estándar',
    description: 'Balance equilibrado de 1 y 2 columnas',
    layouts: DEFAULT_LAYOUTS,
  },
  compact: {
    label: 'Compacto',
    description: 'Más tarjetas juntas en 2 columnas',
    layouts: {
      today: [
        { id: 'calories', visible: true, span: 'half' },
        { id: 'hydration', visible: true, span: 'half' },
        { id: 'macros', visible: true, span: 'half' },
        { id: 'daily_activity', visible: true, span: 'full' },
        { id: 'meals', visible: true, span: 'full' },
      ],
      progress: [
        { id: 'current_weight', visible: true, span: 'half' },
        { id: 'daily_goal', visible: true, span: 'half' },
        { id: 'weight_chart', visible: true, span: 'full' },
        { id: 'weekly_summary', visible: true, span: 'full' },
        { id: 'consistency_calendar', visible: true, span: 'full' },
      ],
    },
  },
  minimal: {
    label: 'Minimalista',
    description: 'Solo las métricas esenciales',
    layouts: {
      today: [
        { id: 'calories', visible: true, span: 'half' },
        { id: 'hydration', visible: true, span: 'half' },
        { id: 'meals', visible: true, span: 'full' },
        { id: 'daily_activity', visible: false, span: 'full' },
        { id: 'macros', visible: false, span: 'full' },
      ],
      progress: [
        { id: 'current_weight', visible: true, span: 'full' },
        { id: 'weight_chart', visible: true, span: 'full' },
        { id: 'daily_goal', visible: false, span: 'half' },
        { id: 'consistency_calendar', visible: false, span: 'full' },
        { id: 'weekly_summary', visible: false, span: 'full' },
      ],
    },
  },
};

export function normalizeLayout(
  screen: DashboardScreenKey,
  rawCards?: unknown
): DashboardCardConfig[] {
  const registry = CARD_REGISTRY[screen];
  const byId = new Map(registry.map((m) => [m.id, m]));
  const result: DashboardCardConfig[] = [];
  const seen = new Set<string>();

  if (Array.isArray(rawCards)) {
    for (const item of rawCards) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Partial<DashboardCardConfig>;
      if (typeof candidate.id !== 'string') continue;
      const meta = byId.get(candidate.id);
      if (!meta || seen.has(meta.id)) continue;

      const requestedSpan: CardSpan =
        candidate.span === 'half' || candidate.span === 'full'
          ? candidate.span
          : meta.defaultSpan;
      const span = meta.allowedSpans.includes(requestedSpan)
        ? requestedSpan
        : meta.defaultSpan;

      result.push({
        id: meta.id,
        visible:
          typeof candidate.visible === 'boolean'
            ? candidate.visible
            : meta.defaultVisible,
        span,
      });
      seen.add(meta.id);
    }
  }

  for (const meta of registry) {
    if (!seen.has(meta.id)) {
      result.push({
        id: meta.id,
        visible: meta.defaultVisible,
        span: meta.defaultSpan,
      });
    }
  }

  if (!result.some((c) => c.visible) && result.length > 0) {
    result[0] = { ...result[0], visible: true };
  }

  return result;
}

export interface PackedBentoItem {
  id: string;
  requestedSpan: CardSpan;
  resolvedSpan: CardSpan;
}

export type PackedBentoRow =
  | { type: 'single'; items: [PackedBentoItem] }
  | { type: 'pair'; items: [PackedBentoItem, PackedBentoItem] };

/**
 * Packs visible cards into a 2-column Bento grid:
 * - Consecutive `half` cards pair side-by-side.
 * - Any `full` card occupies its own row.
 * - An orphan `half` card automatically expands to `resolvedSpan: 'full'`
 *   so there are never awkward empty gaps.
 */
export function packBentoRows(cards: DashboardCardConfig[]): PackedBentoRow[] {
  const visible = cards.filter((c) => c.visible);
  const rows: PackedBentoRow[] = [];

  let i = 0;
  while (i < visible.length) {
    const current = visible[i];
    const next = visible[i + 1];

    if (current.span === 'half' && next?.span === 'half') {
      rows.push({
        type: 'pair',
        items: [
          { id: current.id, requestedSpan: 'half', resolvedSpan: 'half' },
          { id: next.id, requestedSpan: 'half', resolvedSpan: 'half' },
        ],
      });
      i += 2;
      continue;
    }

    rows.push({
      type: 'single',
      items: [
        {
          id: current.id,
          requestedSpan: current.span,
          resolvedSpan: 'full',
        },
      ],
    });
    i += 1;
  }

  return rows;
}

export function toggleCardVisibility(
  cards: DashboardCardConfig[],
  id: string
): DashboardCardConfig[] {
  const target = cards.find((c) => c.id === id);
  if (!target) return cards;

  const visibleCount = cards.filter((c) => c.visible).length;
  if (target.visible && visibleCount <= 1) {
    return cards;
  }

  return cards.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c));
}

export function moveCard(
  cards: DashboardCardConfig[],
  id: string,
  direction: 'up' | 'down'
): DashboardCardConfig[] {
  const index = cards.findIndex((c) => c.id === id);
  if (index === -1) return cards;

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= cards.length) return cards;

  const next = [...cards];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function toggleCardSpan(
  screen: DashboardScreenKey,
  cards: DashboardCardConfig[],
  id: string
): DashboardCardConfig[] {
  const meta = getCardMeta(screen, id);
  if (!meta || meta.allowedSpans.length < 2) return cards;

  return cards.map((c) => {
    if (c.id !== id) return c;
    return { ...c, span: c.span === 'half' ? 'full' : 'half' };
  });
}
