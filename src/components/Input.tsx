import React from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  helperText,
  containerClassName = '',
  className = '',
  ...props
}: InputProps) {
  return (
    <View className={`gap-1.5 ${containerClassName}`}>
      {label ? (
        <Text className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor="#94a3b8"
        className={`h-12 rounded-xl border bg-white px-3.5 text-base text-slate-900 dark:bg-slate-900 dark:text-slate-100 ${
          error
            ? 'border-rose-500 dark:border-rose-400'
            : 'border-slate-300 dark:border-slate-700'
        } ${className}`}
        {...props}
      />
      {error ? (
        <Text className="text-xs text-rose-600 dark:text-rose-400">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-slate-500 dark:text-slate-400">{helperText}</Text>
      ) : null}
    </View>
  );
}
