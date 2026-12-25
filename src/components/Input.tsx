import React, { useState } from 'react';
import { View, type TextInputProps } from 'react-native';

import { AppText, AppTextInput } from '@/src/components/AppText';
import { useAppTheme } from '@/src/theme/ThemeProvider';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  tabular?: boolean;
}

export function Input({
  label,
  error,
  helperText,
  containerClassName = '',
  className = '',
  tabular = false,
  accessibilityLabel,
  placeholder,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const borderClass = error
    ? 'border-rose-500'
    : focused
      ? 'border-lime-accent'
      : 'border-border-subtle';

  return (
    <View className={`gap-1.5 ${containerClassName}`}>
      {label ? (
        <AppText weight="medium" className="text-xs text-text-secondary">
          {label}
        </AppText>
      ) : null}
      <AppTextInput
        tabular={tabular}
        accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`h-[52px] rounded-2xl border bg-surface-elevated px-4 text-base text-text-primary ${borderClass} ${className}`}
        {...props}
      />
      {error ? (
        <AppText className="text-xs text-rose-600 dark:text-rose-400">{error}</AppText>
      ) : helperText ? (
        <AppText className="text-xs text-text-muted">{helperText}</AppText>
      ) : null}
    </View>
  );
}
