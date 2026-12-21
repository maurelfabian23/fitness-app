import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/src/components/AppText';
import { EASE_OUT_ORGANIC, MOTION_DURATIONS } from '@/src/lib/motion';

interface ProgressBarProps {
  label: string;
  current: number;
  target: number;
  unit?: string;
  barColorClassName?: string;
  barColor?: string;
}

export function ProgressBar({
  label,
  current,
  target,
  unit = 'g',
  barColorClassName = 'bg-lime-accent',
  barColor,
}: ProgressBarProps) {
  const safeTarget = target > 0 ? target : 1;
  const pct = Math.min(100, Math.max(0, Math.round((current / safeTarget) * 100)));
  const reducedMotion = useReducedMotion();
  const animatedPct = useSharedValue(reducedMotion ? pct : 0);

  useEffect(() => {
    if (reducedMotion) {
      animatedPct.value = pct;
      return;
    }
    animatedPct.value = withTiming(pct, {
      duration: MOTION_DURATIONS.slow,
      easing: EASE_OUT_ORGANIC,
    });
  }, [animatedPct, pct, reducedMotion]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${animatedPct.value}%` as `${number}%`,
  }));

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <AppText weight="medium" className="text-xs text-text-secondary">
          {label}
        </AppText>
        <AppText weight="semibold" tabular className="text-xs text-text-primary">
          {Math.round(current)}{' '}
          <AppText weight="regular" tabular className="text-xs text-text-secondary">
            / {Math.round(target)} {unit}
          </AppText>
        </AppText>
      </View>
      <View className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated">
        <Animated.View
          className={`h-full rounded-full ${barColor ? '' : barColorClassName}`}
          style={[barStyle, barColor ? { backgroundColor: barColor } : undefined]}
        />
      </View>
    </View>
  );
}
