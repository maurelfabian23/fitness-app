import '../global.css';
import 'react-native-url-polyfill/auto';
import 'react-native-reanimated';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { AuthProvider, useAuth } from '@/src/features/auth/AuthProvider';
import { asyncStoragePersister, queryClient } from '@/src/lib/queryClient';
import { ThemeProvider as AppThemeProvider, useAppTheme } from '@/src/theme/ThemeProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen was already hidden
});

function RootNavigator() {
  const { session, profile, loading } = useAuth();
  const { resolvedScheme } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loading]);

  useEffect(() => {
    if (loading) return;

    const segmentList = segments as string[];
    const inAuthGroup = segmentList[0] === '(auth)';
    const currentAuthScreen = segmentList[1];

    if (!session) {
      if (!inAuthGroup || currentAuthScreen === 'onboarding') {
        router.replace('/(auth)/login');
      }
      return;
    }

    if (!profile?.onboarding_completed) {
      if (!inAuthGroup || currentAuthScreen !== 'onboarding') {
        router.replace('/(auth)/onboarding');
      }
      return;
    }

    if (inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [loading, session, profile?.onboarding_completed, segments, router]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#10b981" />
        <Text className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
          Cargando tu espacio fitness...
        </Text>
      </View>
    );
  }

  return (
    <NavigationThemeProvider
      value={resolvedScheme === 'dark' ? DarkTheme : DefaultTheme}
    >
      <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: asyncStoragePersister }}
    >
      <AppThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </AppThemeProvider>
    </PersistQueryClientProvider>
  );
}
