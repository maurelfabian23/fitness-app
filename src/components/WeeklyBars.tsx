import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';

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

export function WeeklyBars({ data = DEFAULT_WEEK_DATA, height = 84 }: WeeklyBarsProps) {
  return (
    <View className="flex-row items-end justify-between gap-2 pt-2">
      {data.map((item) => {
        const clamped = Math.min(100, Math.max(8, item.pct));
        return (
          <View key={item.day} className="flex-1 items-center gap-2">
            <View
              style={{ height }}
              className="w-3.5 justify-end overflow-hidden rounded-full bg-surface-elevated"
            >
              <View
                style={{ height: `${clamped}%` }}
                className={`w-full rounded-full ${
                  item.active ? 'bg-lime-accent' : 'bg-lime-accent/80'
                }`}
              />
            </View>
            <AppText
              weight={item.active ? 'bold' : 'medium'}
              className={`text-[11px] ${
                item.active ? 'text-white' : 'text-text-secondary'
              }`}
            >
              {item.day}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}
