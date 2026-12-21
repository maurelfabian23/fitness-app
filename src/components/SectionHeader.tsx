import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, rightSlot }: SectionHeaderProps) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <View className="flex-1 pr-2">
        <AppText weight="bold" className="text-lg text-text-primary">
          {title}
        </AppText>
        {subtitle ? (
          <AppText className="mt-0.5 text-xs text-text-secondary">{subtitle}</AppText>
        ) : null}
      </View>
      {rightSlot}
    </View>
  );
}
