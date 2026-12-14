import React from 'react';
import { Text, View } from 'react-native';

interface ProgressBarProps {
  label: string;
  current: number;
  target: number;
  unit?: string;
  barColorClassName?: string;
}

export function ProgressBar({
  label,
  current,
  target,
  unit = 'g',
  barColorClassName = 'bg-emerald-500',
}: ProgressBarProps) {
  const safeTarget = target > 0 ? target : 1;
  const pct = Math.min(100, Math.max(0, Math.round((current / safeTarget) * 100)));

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </Text>
        <Text className="text-xs font-semibold text-slate-800 dark:text-slate-100">
          {Math.round(current)} / {Math.round(target)} {unit}
        </Text>
      </View>
      <View className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <View
          className={`h-full rounded-full ${barColorClassName}`}
          style={{ width: `${pct}%` }}
        />
      </View>
    </View>
  );
}
