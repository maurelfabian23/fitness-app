import React from 'react';
import { Text, View } from 'react-native';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}

export function SectionHeader({ title, subtitle, rightSlot }: SectionHeaderProps) {
  return (
    <View className="mb-2 flex-row items-center justify-between">
      <View className="flex-1 pr-2">
        <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightSlot}
    </View>
  );
}
