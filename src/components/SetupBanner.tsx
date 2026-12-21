import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/src/components/AppText';

export function SetupBanner() {
  return (
    <View className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
      <AppText weight="semibold" className="text-sm text-amber-700 dark:text-amber-300">
        Falta configurar Supabase (.env)
      </AppText>
      <AppText className="mt-1 text-xs leading-5 text-amber-700/80 dark:text-amber-200/80">
        Copia .env.example a .env y agrega EXPO_PUBLIC_SUPABASE_URL y
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY para habilitar el registro e inicio de sesión.
      </AppText>
    </View>
  );
}
