import React, { useEffect, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { AppText } from '@/src/components/AppText';
import type { WeightPoint } from '@/src/features/goals/progressMath';
import { EASE_OUT_ORGANIC, MOTION_DURATIONS, SPRING_ORGANIC } from '@/src/lib/motion';
import { useAppTheme } from '@/src/theme/ThemeProvider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface WeightChartProps {
  points: WeightPoint[];
  height?: number;
}

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function WeightChart({ points, height = 148 }: WeightChartProps) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const reducedMotion = useReducedMotion();
  const chartProgress = useSharedValue(reducedMotion ? 1 : 0);
  const lastDotScale = useSharedValue(reducedMotion ? 5 : 0);

  const lastPointKey = points.length > 0 ? points[points.length - 1].log_date : '';

  useEffect(() => {
    if (width <= 0 || points.length === 0) return;
    if (reducedMotion) {
      chartProgress.value = 1;
      lastDotScale.value = 5;
      return;
    }

    chartProgress.value = 0;
    lastDotScale.value = 0;
    chartProgress.value = withTiming(1, {
      duration: MOTION_DURATIONS.slow,
      easing: EASE_OUT_ORGANIC,
    });
    lastDotScale.value = withDelay(180, withSpring(5, SPRING_ORGANIC));
  }, [chartProgress, lastDotScale, lastPointKey, points.length, reducedMotion, width]);

  const chartAnimStyle = useAnimatedStyle(() => ({
    opacity: chartProgress.value,
    transform: [
      { translateY: interpolate(chartProgress.value, [0, 1], [8, 0]) },
      { scaleY: interpolate(chartProgress.value, [0, 1], [0.92, 1]) },
    ],
  }));

  const lastDotProps = useAnimatedProps(() => ({
    r: Math.max(0, lastDotScale.value),
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== width) {
      setWidth(nextWidth);
    }
  };

  if (points.length === 0) {
    return (
      <View
        style={{ height }}
        className="items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-elevated/50 px-4"
      >
        <AppText weight="semibold" className="text-sm text-text-primary">
          Sin registros en este rango
        </AppText>
        <AppText className="mt-1 text-center text-xs text-text-secondary">
          Registra tu peso corporal para ver tu línea de evolución.
        </AppText>
      </View>
    );
  }

  const weights = points.map((p) => p.weight_kg);
  const rawMin = Math.min(...weights);
  const rawMax = Math.max(...weights);
  const pad = Math.max(0.5, (rawMax - rawMin) * 0.2);
  const minVal = rawMin - pad;
  const maxVal = rawMax + pad;
  const span = Math.max(0.5, maxVal - minVal);

  const padX = 12;
  const padY = 14;
  const innerW = Math.max(10, width - padX * 2);
  const innerH = Math.max(10, height - padY * 2);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padX + innerW / 2
        : padX + (idx / (points.length - 1)) * innerW;
    const y = padY + (1 - (p.weight_kg - minVal) / span) * innerH;
    return { x, y, ...p };
  });

  const linePath =
    coords.length > 1
      ? coords
          .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
          .join(' ')
      : '';

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  const first = points[0];
  const last = points[points.length - 1];

  return (
    <View onLayout={handleLayout} className="w-full">
      <View style={{ height }}>
        {width > 0 ? (
          <Animated.View style={[{ height }, chartAnimStyle]}>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.accent} stopOpacity="0.28" />
                  <Stop offset="1" stopColor={colors.accent} stopOpacity="0.0" />
                </LinearGradient>
              </Defs>

              {/* Subtle horizontal grid */}
              {[0, 0.5, 1].map((t) => {
                const y = padY + t * innerH;
                return (
                  <Line
                    key={t}
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke={colors.borderSubtle}
                    strokeWidth={1}
                    strokeDasharray="3 4"
                  />
                );
              })}

              {areaPath ? <Path d={areaPath} fill="url(#weightAreaGrad)" /> : null}
              {linePath ? (
                <Path
                  d={linePath}
                  fill="none"
                  stroke={colors.accent}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {coords.map((c, idx) => {
                const isLast = idx === coords.length - 1;
                if (isLast) {
                  return (
                    <AnimatedCircle
                      key={c.log_date}
                      cx={c.x}
                      cy={c.y}
                      fill={colors.accent}
                      stroke={colors.accent}
                      strokeWidth={2}
                      animatedProps={lastDotProps}
                    />
                  );
                }
                return (
                  <Circle
                    key={c.log_date}
                    cx={c.x}
                    cy={c.y}
                    r={3.2}
                    fill={colors.surface}
                    stroke={colors.accent}
                    strokeWidth={2}
                  />
                );
              })}
            </Svg>
          </Animated.View>
        ) : null}
      </View>

      <View className="mt-1 flex-row items-center justify-between px-1">
        <AppText tabular className="text-[11px] text-text-secondary">
          {formatShortDate(first.log_date)} · {first.weight_kg.toFixed(1)} kg
        </AppText>
        {points.length > 1 ? (
          <AppText tabular className="text-[11px] text-accent-fg">
            {formatShortDate(last.log_date)} · {last.weight_kg.toFixed(1)} kg
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
