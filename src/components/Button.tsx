import React from 'react';
import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  className?: string;
}

const VARIANT_CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-emerald-600 active:bg-emerald-700 dark:bg-emerald-500 dark:active:bg-emerald-600',
  secondary: 'bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:active:bg-slate-700',
  outline:
    'border border-slate-300 bg-transparent active:bg-slate-100 dark:border-slate-700 dark:active:bg-slate-800',
  danger: 'bg-rose-600 active:bg-rose-700 dark:bg-rose-500 dark:active:bg-rose-600',
};

const VARIANT_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-slate-900 dark:text-slate-100',
  outline: 'text-slate-900 dark:text-slate-100',
  danger: 'text-white',
};

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      disabled={isDisabled}
      className={`h-12 flex-row items-center justify-center rounded-xl px-4 ${VARIANT_CONTAINER[variant]} ${isDisabled ? 'opacity-50' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'danger' ? '#ffffff' : '#10b981'}
        />
      ) : (
        <Text className={`text-base font-semibold ${VARIANT_TEXT[variant]}`}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
