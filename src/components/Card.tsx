import React from 'react';
import { View, type ViewProps } from 'react-native';

type CardVariant = 'default' | 'elevated' | 'accent';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  variant?: CardVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'border border-border-subtle bg-surface',
  elevated: 'border border-border-subtle bg-surface-elevated',
  accent: 'border border-lime-accent/30 bg-lime-accent/10',
};

export function Card({
  children,
  variant = 'default',
  className = '',
  ...props
}: CardProps) {
  return (
    <View
      className={`rounded-3xl p-5 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </View>
  );
}
