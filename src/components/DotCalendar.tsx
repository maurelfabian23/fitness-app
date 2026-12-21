import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/src/components/AppText';
import { EASE_OUT_ORGANIC, MOTION_DURATIONS } from '@/src/lib/motion';

export interface DotCalendarMonth {
  label: string;
  activeDays?: number[];
  highlightDays?: number[];
  totalDays?: number;
}

interface DotCalendarProps {
  months?: DotCalendarMonth[];
}

const DEFAULT_MONTHS: DotCalendarMonth[] = [
  { label: 'Oct', activeDays: [2, 5, 9, 12, 16, 19, 23], highlightDays: [12, 23], totalDays: 28 },
  { label: 'Nov', activeDays: [1, 4, 8, 11, 15, 18, 22, 25], highlightDays: [15, 25], totalDays: 28 },
  { label: 'Dic', activeDays: [2, 6, 9, 13], highlightDays: [13], totalDays: 28 },
];

interface AnimatedMonthColumnProps {
  month: DotCalendarMonth;
  index: number;
}

function AnimatedMonthColumn({ month, index }: AnimatedMonthColumnProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 1;
      return;
    }
    progress.value = withDelay(
      index * 50,
      withTiming(1, {
        duration: MOTION_DURATIONS.normal,
        easing: EASE_OUT_ORGANIC,
      })
    );
  }, [index, progress, reducedMotion]);

  const colStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: interpolate(progress.value, [0, 1], [6, 0]) }],
  }));

  const total = month.totalDays ?? 28;
  const activeSet = new Set(month.activeDays ?? []);
  const highlightSet = new Set(month.highlightDays ?? []);
  const rowCount = Math.ceil(total / 7);
  const rows = Array.from({ length: rowCount }, (_, i) => i);
  const cols = [0, 1, 2, 3, 4, 5, 6];

  return (
    <Animated.View style={colStyle} className="flex-1 items-center">
      <AppText weight="semibold" className="mb-2.5 text-xs text-text-primary">
        {month.label}
      </AppText>
      <View className="gap-1.5">
        {rows.map((row) => (
          <View key={row} className="flex-row gap-1.5">
            {cols.map((col) => {
              const dayIndex = row * 7 + col + 1;
              if (dayIndex > total) {
                return <View key={col} className="h-2 w-2" />;
              }
              const isHighlight = highlightSet.has(dayIndex);
              const isActive = activeSet.has(dayIndex);

              return (
                <View
                  key={col}
                  className={`h-2 w-2 rounded-full ${
                    isHighlight
                      ? 'bg-lime-accent'
                      : isActive
                        ? 'bg-text-primary'
                        : 'bg-border-subtle'
                  }`}
                />
              );
            })}
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

export function DotCalendar({ months = DEFAULT_MONTHS }: DotCalendarProps) {
  return (
    <View className="flex-row justify-between gap-3">
      {months.map((month, idx) => (
        <AnimatedMonthColumn key={month.label} month={month} index={idx} />
      ))}
    </View>
  );
}
