import React from 'react';
import { View } from 'react-native';

import { BentoReveal } from '@/src/components/Motion';
import { packBentoRows } from '@/src/features/settings/bentoLayout';
import type { CardSpan, DashboardCardConfig } from '@/src/features/settings/types';

interface BentoGridProps {
  cards: DashboardCardConfig[];
  renderCard: (id: string, resolvedSpan: CardSpan) => React.ReactNode;
  startRevealIndex?: number;
  rowGapClassName?: string;
}

export function BentoGrid({
  cards,
  renderCard,
  startRevealIndex = 1,
  rowGapClassName = 'mb-4',
}: BentoGridProps) {
  const rows = packBentoRows(cards);

  return (
    <View>
      {rows.map((row, rowIndex) => {
        const revealIndex = startRevealIndex + rowIndex;
        if (row.type === 'pair') {
          const [first, second] = row.items;
          return (
            <BentoReveal key={`${first.id}-${second.id}-pair`} index={revealIndex}>
              <View className={`${rowGapClassName} flex-row items-stretch gap-3`}>
                <View className="flex-1">{renderCard(first.id, 'half')}</View>
                <View className="flex-1">{renderCard(second.id, 'half')}</View>
              </View>
            </BentoReveal>
          );
        }

        const item = row.items[0];
        return (
          <BentoReveal key={`${item.id}-${item.resolvedSpan}`} index={revealIndex}>
            <View className={rowGapClassName}>{renderCard(item.id, 'full')}</View>
          </BentoReveal>
        );
      })}
    </View>
  );
}
