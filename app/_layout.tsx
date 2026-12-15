import '../global.css';
import 'react-native-url-polyfill/auto';
import 'react-native-reanimated';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  type Theme,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { AuthProvider, useAuth } from '@/src/features/auth/AuthProvider';
import { asyncStoragePersister, queryClient } from '@/src/lib/queryClient';
import { ThemeProvider as AppThemeProvider } from '@/src/theme/ThemeProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen was already hidden
});

const APP_DARK_THEME: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#D2FF57',
    background: '#0D0E10',
    card: '#191A1F',
    text: '#FFFFFF',
    border: '#2A2C34',
    notification: '#D2FF57',
  },
};

function RootNavigator() {
  const { session, profile, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded, fontError] = useFonts({
    'PlusJakartaSans-Regular': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
    'PlusJakartaSans-Medium': require('../assets/fonts/PlusJakartaSans-Medium.ttf'),
    'PlusJakartaSans-SemiBold': require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    'PlusJakartaSans-Bold': require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
    'PlusJakartaSans-ExtraBold': require('../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
  });

  const ready = !loading && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  useEffect(() => {
    if (!ready) return;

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
  }, [ready, session, profile?.onboarding_completed, segments, router]);

  if (!ready) {
    return (
      <View className="flex-1 items-center justify-center bg-obsidian">
        <ActivityIndicator size="large" color="#D2FF57" />
        {(fontsLoaded || Boolean(fontError)) ? (
          <AppText weight="medium" className="mt-3 text-sm text-text-secondary">
            Cargando tu espacio fitness...
          </AppText>
        ) : null}
      </View>
    );
  }

  return (
    <NavigationThemeProvider value={APP_DARK_THEME}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          animationDuration: 220,
          contentStyle: { backgroundColor: '#0D0E10' },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="food/add"
          options={{
            presentation: 'modal',
            animation: 'fade',
            animationDuration: 220,
          }}
        />
        <Stack.Screen
          name="food/scan"
          options={{
            presentation: 'modal',
            animation: 'fade',
            animationDuration: 220,
          }}
        />
        <Stack.Screen name="plans/[id]" />
        <Stack.Screen name="meals/[id]" />
        <Stack.Screen name="reminders" />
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
