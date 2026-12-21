import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/src/components/AppText';
import { SPRING_ORGANIC } from '@/src/lib/motion';

export interface WeeklyBarItem {
  day: string;
  pct: number;
  active?: boolean;
}

interface WeeklyBarsProps {
  data?: WeeklyBarItem[];
  height?: number;
}

const DEFAULT_WEEK_DATA: WeeklyBarItem[] = [
  { day: 'Lun', pct: 45 },
  { day: 'Mar', pct: 35 },
  { day: 'Mié', pct: 68 },
  { day: 'Jue', pct: 62 },
  { day: 'Vie', pct: 74 },
  { day: 'Sáb', pct: 88, active: true },
  { day: 'Dom', pct: 52 },
];

interface AnimatedBarProps {
  item: WeeklyBarItem;
  trackHeight: number;
  index: number;
}

function AnimatedBar({ item, trackHeight, index }: AnimatedBarProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.min(100, Math.max(8, item.pct));
  const targetPx = (clamped / 100) * trackHeight;
  const barHeight = useSharedValue(reducedMotion ? targetPx : 0);

  useEffect(() => {
    if (reducedMotion) {
      barHeight.value = targetPx;
      return;
    }
    barHeight.value = withDelay(
      index * 35,
      withSpring(targetPx, SPRING_ORGANIC)
    );
  }, [barHeight, index, reducedMotion, targetPx]);

  const barStyle = useAnimatedStyle(() => ({
    height: Math.max(0, barHeight.value),
  }));

  return (
    <View className="flex-1 items-center gap-2">
      <View
        style={{ height: trackHeight }}
        className="w-3.5 justify-end overflow-hidden rounded-full bg-surface-elevated"
      >
        <Animated.View
          style={barStyle}
          className={`w-full rounded-full ${
            item.active ? 'bg-lime-accent' : 'bg-lime-accent/80'
          }`}
        />
      </View>
      <AppText
        weight={item.active ? 'bold' : 'medium'}
        className={`text-[11px] ${
          item.active ? 'text-text-primary' : 'text-text-secondary'
        }`}
      >
        {item.day}
      </AppText>
    </View>
  );
}

export function WeeklyBars({ data = DEFAULT_WEEK_DATA, height = 84 }: WeeklyBarsProps) {
  return (
    <View className="flex-row items-end justify-between gap-2 pt-2">
      {data.map((item, idx) => (
        <AnimatedBar key={item.day} item={item} trackHeight={height} index={idx} />
      ))}
    </View>
  );
}
