import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';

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

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <AppText weight="medium" className="text-xs text-text-secondary">
          {label}
        </AppText>
        <AppText weight="semibold" tabular className="text-xs text-white">
          {Math.round(current)}{' '}
          <AppText weight="regular" tabular className="text-xs text-text-secondary">
            / {Math.round(target)} {unit}
          </AppText>
        </AppText>
      </View>
      <View className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated">
        <View
          className={`h-full rounded-full ${barColor ? '' : barColorClassName}`}
          style={{
            width: `${pct}%`,
            ...(barColor ? { backgroundColor: barColor } : {}),
          }}
        />
      </View>
    </View>
  );
}
