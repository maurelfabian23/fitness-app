import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';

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

export function DotCalendar({ months = DEFAULT_MONTHS }: DotCalendarProps) {
  return (
    <View className="flex-row justify-between gap-3">
      {months.map((month) => {
        const total = month.totalDays ?? 28;
        const activeSet = new Set(month.activeDays ?? []);
        const highlightSet = new Set(month.highlightDays ?? []);
        const rowCount = Math.ceil(total / 7);
        const rows = Array.from({ length: rowCount }, (_, i) => i);
        const cols = [0, 1, 2, 3, 4, 5, 6];

        return (
          <View key={month.label} className="flex-1 items-center">
            <AppText weight="semibold" className="mb-2.5 text-xs text-white">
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
                              ? 'bg-white'
                              : 'bg-border-subtle'
                        }`}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
