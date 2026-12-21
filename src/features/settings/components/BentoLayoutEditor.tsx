import {
  ArrowDown,
  ArrowUp,
  Columns2,
  Eye,
  EyeOff,
  RotateCcw,
  Square,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { ScalePressable } from '@/src/components/Motion';
import {
  getCardMeta,
  LAYOUT_PRESETS,
  moveCard,
  packBentoRows,
  toggleCardSpan,
  toggleCardVisibility,
} from '@/src/features/settings/bentoLayout';
import type {
  DashboardScreenKey,
  LayoutPresetId,
} from '@/src/features/settings/types';
import { hapticLight, hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';

interface BentoLayoutEditorProps {
  initialScreen?: DashboardScreenKey;
}

const PRESET_IDS: LayoutPresetId[] = ['standard', 'compact', 'minimal'];

export function BentoLayoutEditor({
  initialScreen = 'today',
}: BentoLayoutEditorProps) {
  const {
    layouts,
    colors,
    updateLayout,
    applyLayoutPreset,
    resetLayout,
  } = useAppTheme();

  const [activeScreen, setActiveScreen] =
    useState<DashboardScreenKey>(initialScreen);

  const cards = layouts[activeScreen];
  const packedRows = useMemo(() => packBentoRows(cards), [cards]);
  const visibleCount = useMemo(
    () => cards.filter((c) => c.visible).length,
    [cards]
  );

  const handleToggleVisible = (id: string) => {
    const next = toggleCardVisibility(cards, id);
    if (next === cards) return;
    hapticSelection();
    updateLayout(activeScreen, next);
  };

  const handleMove = (id: string, direction: 'up' | 'down') => {
    const next = moveCard(cards, id, direction);
    if (next === cards) return;
    hapticLight();
    updateLayout(activeScreen, next);
  };

  const handleToggleSpan = (id: string) => {
    const next = toggleCardSpan(activeScreen, cards, id);
    if (next === cards) return;
    hapticSelection();
    updateLayout(activeScreen, next);
  };

  const handleApplyPreset = (presetId: LayoutPresetId) => {
    hapticSuccess();
    applyLayoutPreset(activeScreen, presetId);
  };

  const handleReset = () => {
    hapticLight();
    resetLayout(activeScreen);
  };

  return (
    <View className="gap-4">
      {/* Screen Switcher */}
      <View className="flex-row rounded-2xl border border-border-subtle bg-surface-elevated p-1">
        {(
          [
            { key: 'today', label: 'Hoy' },
            { key: 'progress', label: 'Progreso' },
          ] as const
        ).map((tab) => {
          const active = activeScreen === tab.key;
          return (
            <ScalePressable
              key={tab.key}
              containerClassName="flex-1"
              haptic="none"
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                hapticSelection();
                setActiveScreen(tab.key);
              }}
              className={`items-center rounded-xl py-2.5 ${
                active ? 'bg-lime-accent' : ''
              }`}
            >
              <AppText
                weight={active ? 'bold' : 'medium'}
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

      {/* Live Mini Bento Preview */}
      <View className="gap-2 rounded-2xl border border-border-subtle bg-obsidian p-3">
        <View className="flex-row items-center justify-between px-0.5">
          <AppText weight="semibold" className="text-[11px] text-text-secondary">
            Vista previa de la grid
          </AppText>
          <AppText tabular className="text-[11px] text-accent-fg">
            {visibleCount} {visibleCount === 1 ? 'tarjeta' : 'tarjetas'}
          </AppText>
        </View>

        <View className="gap-1.5">
          {packedRows.map((row, idx) => {
            if (row.type === 'pair') {
              return (
                <View key={`row-${idx}`} className="flex-row gap-1.5">
                  {row.items.map((item) => {
                    const meta = getCardMeta(activeScreen, item.id);
                    return (
                      <View
                        key={item.id}
                        className="flex-1 items-center justify-center rounded-xl border border-border-subtle bg-surface px-2 py-2.5"
                      >
                        <AppText
                          weight="semibold"
                          numberOfLines={1}
                          className="text-[10px] text-text-primary"
                        >
                          {meta?.title ?? item.id}
                        </AppText>
                      </View>
                    );
                  })}
                </View>
              );
            }

            const item = row.items[0];
            const meta = getCardMeta(activeScreen, item.id);
            const autoExpanded =
              item.requestedSpan === 'half' && item.resolvedSpan === 'full';

            return (
              <View
                key={`row-${idx}`}
                className="flex-row items-center justify-between rounded-xl border border-border-subtle bg-surface px-3 py-2.5"
              >
                <AppText
                  weight="semibold"
                  numberOfLines={1}
                  className="text-[10px] text-text-primary"
                >
                  {meta?.title ?? item.id}
                </AppText>
                <AppText className="text-[9px] text-text-muted">
                  {autoExpanded ? 'Auto-expandida' : 'Ancho completo'}
                </AppText>
              </View>
            );
          })}
        </View>
      </View>

      {/* Quick Presets */}
      <View className="gap-2">
        <AppText weight="semibold" className="text-xs text-text-secondary">
          Presets rápidos
        </AppText>
        <View className="flex-row gap-2">
          {PRESET_IDS.map((presetId) => {
            const preset = LAYOUT_PRESETS[presetId];
            return (
              <ScalePressable
                key={presetId}
                containerClassName="flex-1"
                haptic="none"
                onPress={() => handleApplyPreset(presetId)}
                className="items-center rounded-full border border-border-subtle bg-surface-elevated py-2 active:border-lime-accent/50 active:bg-lime-accent/15"
              >
                <AppText weight="semibold" className="text-xs text-text-primary">
                  {preset.label}
                </AppText>
              </ScalePressable>
            );
          })}
        </View>
      </View>

      {/* Editable Cards List */}
      <View className="gap-2">
        <AppText weight="semibold" className="text-xs text-text-secondary">
          Orden, visibilidad y tamaño
        </AppText>
        <AppText className="-mt-1 text-[11px] text-text-muted">
          Dos tarjetas medias seguidas se muestran lado a lado. Si una queda sola, se expande automáticamente.
        </AppText>

        {cards.map((card, index) => {
          const meta = getCardMeta(activeScreen, card.id);
          if (!meta) return null;

          const canResize = meta.allowedSpans.length > 1;
          const isOnlyVisible = card.visible && visibleCount <= 1;
          const isFirst = index === 0;
          const isLast = index === cards.length - 1;

          return (
            <View
              key={card.id}
              className={`rounded-2xl border p-3.5 ${
                card.visible
                  ? 'border-border-subtle bg-surface-elevated'
                  : 'border-border-subtle/60 bg-surface-elevated/40 opacity-65'
              }`}
            >
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1">
                  <AppText weight="bold" className="text-sm text-text-primary">
                    {meta.title}
                  </AppText>
                  <AppText className="mt-0.5 text-[11px] text-text-secondary">
                    {meta.description}
                  </AppText>
                </View>

                <ScalePressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    card.visible ? `Ocultar ${meta.title}` : `Mostrar ${meta.title}`
                  }
                  disabled={isOnlyVisible}
                  haptic="none"
                  onPress={() => handleToggleVisible(card.id)}
                  className={`h-9 w-9 items-center justify-center rounded-full border ${
                    card.visible
                      ? 'border-lime-accent/40 bg-lime-accent/15'
                      : 'border-border-subtle bg-surface'
                  } ${isOnlyVisible ? 'opacity-40' : ''}`}
                >
                  {card.visible ? (
                    <Eye size={16} color={colors.accentFg} />
                  ) : (
                    <EyeOff size={16} color={colors.textMuted} />
                  )}
                </ScalePressable>
              </View>

              <View className="mt-3 flex-row items-center justify-between border-t border-border-subtle/70 pt-2.5">
                <View className="flex-row items-center gap-1.5">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Subir ${meta.title}`}
                    disabled={isFirst}
                    onPress={() => handleMove(card.id, 'up')}
                    className={`h-8 w-8 items-center justify-center rounded-full bg-surface ${
                      isFirst ? 'opacity-30' : 'active:bg-border-subtle'
                    }`}
                  >
                    <ArrowUp size={14} color={colors.textPrimary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Bajar ${meta.title}`}
                    disabled={isLast}
                    onPress={() => handleMove(card.id, 'down')}
                    className={`h-8 w-8 items-center justify-center rounded-full bg-surface ${
                      isLast ? 'opacity-30' : 'active:bg-border-subtle'
                    }`}
                  >
                    <ArrowDown size={14} color={colors.textPrimary} />
                  </Pressable>
                </View>

                {canResize ? (
                  <ScalePressable
                    haptic="none"
                    onPress={() => handleToggleSpan(card.id)}
                    className={`flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 ${
                      card.span === 'half'
                        ? 'border-lime-accent/40 bg-lime-accent/15'
                        : 'border-border-subtle bg-surface'
                    }`}
                  >
                    {card.span === 'half' ? (
                      <Columns2 size={13} color={colors.accentFg} />
                    ) : (
                      <Square size={12} color={colors.textSecondary} />
                    )}
                    <AppText
                      weight="semibold"
                      className={`text-[11px] ${
                        card.span === 'half'
                          ? 'text-accent-fg'
                          : 'text-text-secondary'
                      }`}
                    >
                      {card.span === 'half' ? 'Media' : 'Completa'}
                    </AppText>
                  </ScalePressable>
                ) : (
                  <View className="flex-row items-center gap-1.5 rounded-full border border-border-subtle bg-surface/60 px-3 py-1.5">
                    <Square size={11} color={colors.textMuted} />
                    <AppText className="text-[11px] text-text-muted">
                      Completa fija
                    </AppText>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <ScalePressable
        haptic="none"
        onPress={handleReset}
        className="flex-row items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface-elevated py-3 active:bg-border-subtle"
      >
        <RotateCcw size={14} color={colors.textSecondary} />
        <AppText weight="semibold" className="text-xs text-text-secondary">
          Restablecer diseño de {activeScreen === 'today' ? 'Hoy' : 'Progreso'}
        </AppText>
      </ScalePressable>
    </View>
  );
}
