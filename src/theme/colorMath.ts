interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function normalizeHex(input: string): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

export function isValidHex(input: string): boolean {
  return normalizeHex(input) !== null;
}

export function hexToRgb(hex: string): Rgb {
  const normalized = normalizeHex(hex) ?? '#D2FF57';
  const value = normalized.slice(1);
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const toByte = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function hexToRgbTriplet(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  return `${r} ${g} ${b}`;
}

function channelToLinear(channel: number): number {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getOnAccentColor(hex: string): '#0D0E10' | '#FFFFFF' {
  return getRelativeLuminance(hex) > 0.42 ? '#0D0E10' : '#FFFFFF';
}

export function adjustHexBrightness(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex({
    r: r * factor,
    g: g * factor,
    b: b * factor,
  });
}

/**
 * Ensures an accent color used as text or icon foreground on white/light Bento
 * cards achieves at least 4.5:1 WCAG AA contrast.
 */
export function getLightModeAccentFg(hex: string): string {
  const normalized = normalizeHex(hex) ?? '#D2FF57';
  if (getContrastRatio(normalized, '#FFFFFF') >= 4.5) {
    return normalized;
  }

  let candidate = normalized;
  let { r, g, b } = hexToRgb(normalized);
  for (let i = 0; i < 24; i += 1) {
    r *= 0.88;
    g *= 0.88;
    b *= 0.88;
    candidate = rgbToHex({ r, g, b });
    if (getContrastRatio(candidate, '#FFFFFF') >= 4.5) {
      return candidate;
    }
  }
  return candidate;
}
