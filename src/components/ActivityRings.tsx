import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface ActivityRingsProps {
  caloriesPct?: number;
  proteinPct?: number;
  waterPct?: number;
  size?: number;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function ActivityRings({
  caloriesPct = 0,
  proteinPct = 0,
  waterPct = 0,
  size = 116,
}: ActivityRingsProps) {
  const center = size / 2;
  const strokeWidth = 9;
  const gap = 4;

  const rings = [
    {
      radius: center - strokeWidth / 2 - 2,
      pct: clampPct(caloriesPct),
      color: '#D2FF57',
    },
    {
      radius: center - strokeWidth / 2 - 2 - (strokeWidth + gap),
      pct: clampPct(proteinPct),
      color: '#38BDF8',
    },
    {
      radius: center - strokeWidth / 2 - 2 - (strokeWidth + gap) * 2,
      pct: clampPct(waterPct),
      color: '#60A5FA',
    },
  ];

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {rings.map((ring, idx) => {
          const circumference = 2 * Math.PI * ring.radius;
          const visualPct = ring.pct > 0 ? Math.max(4, ring.pct) : 0;
          const dashOffset = circumference - (circumference * visualPct) / 100;

          return (
            <React.Fragment key={idx}>
              <Circle
                cx={center}
                cy={center}
                r={ring.radius}
                stroke="#2A2C34"
                strokeWidth={strokeWidth}
                fill="none"
              />
              {visualPct > 0 ? (
                <Circle
                  cx={center}
                  cy={center}
                  r={ring.radius}
                  stroke={ring.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${circumference} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  fill="none"
                  rotation={-90}
                  origin={`${center}, ${center}`}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}
