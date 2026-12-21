import React from 'react';
import { ActivityIndicator, type PressableProps } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { type HapticFeedbackType, ScalePressable } from '@/src/components/Motion';
import { useAppTheme } from '@/src/theme/ThemeProvider';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  haptic?: HapticFeedbackType;
  className?: string;
}

const VARIANT_CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-lime-accent active:bg-lime-pressed',
  secondary: 'bg-surface-elevated active:bg-border-subtle',
  outline: 'border border-border-subtle bg-transparent active:bg-surface-elevated',
  danger: 'border border-rose-500/40 bg-rose-500/15 active:bg-rose-500/25',
};

const VARIANT_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-on-accent',
  secondary: 'text-text-primary',
  outline: 'text-text-primary',
  danger: 'text-rose-500 dark:text-rose-400',
};

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  haptic = 'light',
  className = '',
  ...props
}: ButtonProps) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  return (
    <ScalePressable
      disabled={isDisabled}
      haptic={haptic}
      containerClassName={className}
      className={`h-14 flex-row items-center justify-center rounded-full px-6 ${VARIANT_CONTAINER[variant]} ${isDisabled ? 'opacity-50' : ''}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? colors.onAccent : colors.accentFg}
        />
      ) : (
        <AppText weight="bold" className={`text-base ${VARIANT_TEXT[variant]}`}>
          {title}
        </AppText>
      )}
    </ScalePressable>
  );
}
