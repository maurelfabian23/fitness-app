import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { EASE_OUT_ORGANIC } from '@/src/lib/motion';
import { useAppTheme } from '@/src/theme/ThemeProvider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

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

interface AnimatedRingProps {
  center: number;
  radius: number;
  strokeWidth: number;
  color: string;
  trackColor: string;
  pct: number;
  index: number;
}

function AnimatedRing({
  center,
  radius,
  strokeWidth,
  color,
  trackColor,
  pct,
  index,
}: AnimatedRingProps) {
  const reducedMotion = useReducedMotion();
  const circumference = 2 * Math.PI * radius;
  const visualPct = pct > 0 ? Math.max(4, pct) : 0;
  const targetOffset = circumference - (circumference * visualPct) / 100;
  const targetOpacity = visualPct > 0 ? 1 : 0;

  const dashOffset = useSharedValue(reducedMotion ? targetOffset : circumference);
  const strokeOpacity = useSharedValue(reducedMotion ? targetOpacity : 0);

  useEffect(() => {
    if (reducedMotion) {
      dashOffset.value = targetOffset;
      strokeOpacity.value = targetOpacity;
      return;
    }

    const delay = index * 65;
    dashOffset.value = withDelay(
      delay,
      withTiming(targetOffset, {
        duration: 480,
        easing: EASE_OUT_ORGANIC,
      })
    );
    strokeOpacity.value = withDelay(
      delay,
      withTiming(targetOpacity, {
        duration: 220,
        easing: EASE_OUT_ORGANIC,
      })
    );
  }, [dashOffset, index, reducedMotion, strokeOpacity, targetOffset, targetOpacity]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: dashOffset.value,
    strokeOpacity: strokeOpacity.value,
  }));

  return (
    <>
      <Circle
        cx={center}
        cy={center}
        r={radius}
        stroke={trackColor}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <AnimatedCircle
        cx={center}
        cy={center}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={`${circumference} ${circumference}`}
        strokeLinecap="round"
        fill="none"
        rotation={-90}
        origin={`${center}, ${center}`}
        animatedProps={animatedProps}
      />
    </>
  );
}

export function ActivityRings({
  caloriesPct = 0,
  proteinPct = 0,
  waterPct = 0,
  size = 116,
}: ActivityRingsProps) {
  const { colors } = useAppTheme();
  const center = size / 2;
  const strokeWidth = 9;
  const gap = 4;

  const rings = [
    {
      radius: center - strokeWidth / 2 - 2,
      pct: clampPct(caloriesPct),
      color: colors.accent,
    },
    {
      radius: center - strokeWidth / 2 - 2 - (strokeWidth + gap),
      pct: clampPct(proteinPct),
      color: colors.protein,
    },
    {
      radius: center - strokeWidth / 2 - 2 - (strokeWidth + gap) * 2,
      pct: clampPct(waterPct),
      color: colors.water,
    },
  ];

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {rings.map((ring, idx) => (
          <AnimatedRing
            key={idx}
            center={center}
            radius={ring.radius}
            strokeWidth={strokeWidth}
            color={ring.color}
            trackColor={colors.borderSubtle}
            pct={ring.pct}
            index={idx}
          />
        ))}
      </Svg>
    </View>
  );
}
