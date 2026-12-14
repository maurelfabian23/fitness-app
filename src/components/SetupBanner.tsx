import React from 'react';
import { Text, View } from 'react-native';

export function SetupBanner() {
  return (
    <View className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-700/60 dark:bg-amber-950/50">
      <Text className="text-sm font-semibold text-amber-900 dark:text-amber-200">
        Falta configurar Supabase (.env)
      </Text>
      <Text className="mt-1 text-xs leading-5 text-amber-800 dark:text-amber-300">
        Copia .env.example a .env y agrega EXPO_PUBLIC_SUPABASE_URL y
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY para habilitar el registro e inicio de sesión.
      </Text>
    </View>
  );
}
