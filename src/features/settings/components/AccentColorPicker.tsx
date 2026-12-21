import { Check, Pipette } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Input } from '@/src/components/Input';
import { ScalePressable } from '@/src/components/Motion';
import { hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import { getOnAccentColor, normalizeHex } from '@/src/theme/colorMath';
import { ACCENT_PRESETS } from '@/src/theme/presets';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export function AccentColorPicker() {
  const {
    accentPreset,
    customAccentHex,
    accentHex,
    colors,
    setAccentPreset,
    setCustomAccentHex,
  } = useAppTheme();

  const [showCustomInput, setShowCustomInput] = useState(
    accentPreset === 'custom'
  );
  const [hexDraft, setHexDraft] = useState(customAccentHex ?? accentHex);
  const [hexError, setHexError] = useState<string | null>(null);

  const selectedLabel =
    accentPreset === 'custom'
      ? `Personalizado (${accentHex})`
      : ACCENT_PRESETS.find((p) => p.id === accentPreset)?.name ?? 'Acid Lime';

  const handleSelectPreset = (id: (typeof ACCENT_PRESETS)[number]['id']) => {
    hapticSelection();
    setHexError(null);
    setAccentPreset(id);
    const chosen = ACCENT_PRESETS.find((p) => p.id === id);
    if (chosen) {
      setHexDraft(chosen.hex);
    }
  };

  const handleApplyCustom = async () => {
    const normalized = normalizeHex(hexDraft);
    if (!normalized) {
      setHexError('Usa un código HEX válido (ej. #22D3EE o #FF5500).');
      return;
    }
    setHexError(null);
    const ok = await setCustomAccentHex(normalized);
    if (ok) {
      setHexDraft(normalized);
      hapticSuccess();
    }
  };

  const previewNormalized = normalizeHex(hexDraft);

  return (
    <View className="gap-3.5">
      <View className="flex-row items-center justify-between">
        <AppText weight="semibold" className="text-xs text-text-secondary">
          Color de acento
        </AppText>
        <AppText weight="semibold" className="text-xs text-accent-fg">
          {selectedLabel}
        </AppText>
      </View>

      {/* 4x2 Swatch Grid */}
      <View className="flex-row flex-wrap gap-y-3">
        {ACCENT_PRESETS.map((preset) => {
          const isSelected = accentPreset === preset.id;
          const checkColor = getOnAccentColor(preset.hex);

          return (
            <View key={preset.id} className="w-1/4 items-center">
              <ScalePressable
                accessibilityRole="button"
                accessibilityLabel={`Color ${preset.name}`}
                accessibilityState={{ selected: isSelected }}
                haptic="none"
                onPress={() => handleSelectPreset(preset.id)}
                className="items-center gap-1.5"
              >
                <View
                  className="h-12 w-12 items-center justify-center rounded-full"
                  style={{
                    borderWidth: 2,
                    borderColor: isSelected ? colors.textPrimary : 'transparent',
                    padding: 2,
                  }}
                >
                  <View
                    className="h-full w-full items-center justify-center rounded-full"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {isSelected ? (
                      <Check size={18} color={checkColor} strokeWidth={3} />
                    ) : null}
                  </View>
                </View>
                <AppText
                  weight={isSelected ? 'bold' : 'medium'}
                  numberOfLines={1}
                  className={`text-[10px] ${
                    isSelected ? 'text-text-primary' : 'text-text-secondary'
                  }`}
                >
                  {preset.name.split(' ')[0]}
                </AppText>
              </ScalePressable>
            </View>
          );
        })}
      </View>

      {/* Custom HEX Toggle */}
      <Pressable
        onPress={() => {
          hapticSelection();
          setShowCustomInput((prev) => !prev);
          setHexError(null);
        }}
        className={`flex-row items-center justify-between rounded-2xl border px-3.5 py-3 ${
          accentPreset === 'custom' || showCustomInput
            ? 'border-lime-accent/40 bg-lime-accent/10'
            : 'border-border-subtle bg-surface-elevated'
        }`}
      >
        <View className="flex-row items-center gap-2.5">
          <View
            className="h-8 w-8 items-center justify-center rounded-full border border-border-subtle"
            style={{
              backgroundColor:
                accentPreset === 'custom' && customAccentHex
                  ? customAccentHex
                  : colors.surface,
            }}
          >
            <Pipette
              size={14}
              color={
                accentPreset === 'custom' && customAccentHex
                  ? getOnAccentColor(customAccentHex)
                  : colors.accentFg
              }
            />
          </View>
          <View>
            <AppText weight="semibold" className="text-xs text-text-primary">
              Color personalizado (HEX)
            </AppText>
            <AppText className="text-[11px] text-text-secondary">
              El contraste de texto se ajusta automáticamente
            </AppText>
          </View>
        </View>
        <AppText weight="bold" className="text-xs text-accent-fg">
          {showCustomInput ? 'Ocultar' : 'Elegir'}
        </AppText>
      </Pressable>

      {showCustomInput ? (
        <View className="gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-3.5">
          <View className="flex-row items-end gap-2.5">
            <Input
              containerClassName="flex-1"
              label="Código HEX"
              placeholder="#D2FF57"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              value={hexDraft}
              onChangeText={(text) => {
                setHexDraft(text);
                if (hexError) setHexError(null);
              }}
              error={hexError ?? undefined}
            />
            <View
              className="mb-[2px] h-[52px] w-[52px] rounded-2xl border border-border-subtle"
              style={{
                backgroundColor: previewNormalized ?? colors.surface,
              }}
            />
          </View>
          <Button
            title="Aplicar color"
            onPress={handleApplyCustom}
            className="h-12"
          />
        </View>
      ) : null}

      {/* Live Contrast Preview */}
      <View className="gap-2.5 rounded-2xl border border-border-subtle bg-surface-elevated p-3.5">
        <View className="flex-row items-center justify-between">
          <AppText weight="medium" className="text-[11px] text-text-secondary">
            Vista previa en vivo
          </AppText>
          <View className="rounded-full bg-lime-accent/15 px-2.5 py-0.5">
            <AppText weight="bold" className="text-[10px] text-accent-fg">
              Badge activo
            </AppText>
          </View>
        </View>
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <AppText weight="bold" className="text-sm text-text-primary">
              Botón principal
            </AppText>
            <AppText weight="semibold" className="text-xs text-accent-fg">
              Texto e íconos con acento
            </AppText>
          </View>
          <View className="rounded-full bg-lime-accent px-4 py-2">
            <AppText weight="bold" className="text-xs text-on-accent">
              Acción
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}
