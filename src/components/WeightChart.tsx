import React, { useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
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

interface WeightChartProps {
  points: WeightPoint[];
  height?: number;
}

function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

export function WeightChart({ points, height = 148 }: WeightChartProps) {
  const [width, setWidth] = useState(0);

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
        <AppText weight="semibold" className="text-sm text-white">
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
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#D2FF57" stopOpacity="0.28" />
                <Stop offset="1" stopColor="#D2FF57" stopOpacity="0.0" />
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
                  stroke="#2A2C34"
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
                stroke="#D2FF57"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}

            {coords.map((c, idx) => {
              const isLast = idx === coords.length - 1;
              return (
                <Circle
                  key={c.log_date}
                  cx={c.x}
                  cy={c.y}
                  r={isLast ? 5 : 3.2}
                  fill={isLast ? '#D2FF57' : '#191A1F'}
                  stroke="#D2FF57"
                  strokeWidth={2}
                />
              );
            })}
          </Svg>
        ) : null}
      </View>

      <View className="mt-1 flex-row items-center justify-between px-1">
        <AppText tabular className="text-[11px] text-text-secondary">
          {formatShortDate(first.log_date)} · {first.weight_kg.toFixed(1)} kg
        </AppText>
        {points.length > 1 ? (
          <AppText tabular className="text-[11px] text-lime-accent">
            {formatShortDate(last.log_date)} · {last.weight_kg.toFixed(1)} kg
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
