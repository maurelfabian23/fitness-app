import { Link, Stack } from 'expo-router';
import React from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export default function NotFoundScreen() {
  const { colors } = useAppTheme();

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Página no encontrada',
          headerShown: true,
          headerStyle: { backgroundColor: colors.canvas },
          headerTintColor: colors.textPrimary,
          headerTitleStyle: { fontFamily: 'PlusJakartaSans-Bold' },
        }}
      />
      <View className="flex-1 items-center justify-center bg-obsidian px-6">
        <AppText weight="extrabold" className="text-2xl text-text-primary">
          Esta pantalla no existe
        </AppText>
        <AppText className="mt-2 text-center text-sm text-text-secondary">
          La ruta solicitada no está disponible.
        </AppText>
        <Link href="/(tabs)" asChild>
          <Pressable className="mt-6 h-12 items-center justify-center rounded-full bg-lime-accent px-6 active:bg-lime-pressed">
            <AppText weight="bold" className="text-sm text-on-accent">
              Volver al inicio
            </AppText>
          </Pressable>
        </Link>
      </View>
    </>
  );
}
