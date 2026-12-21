import '../global.css';
import 'react-native-url-polyfill/auto';
import 'react-native-reanimated';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  type Theme,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { AuthProvider, useAuth } from '@/src/features/auth/AuthProvider';
import { asyncStoragePersister, queryClient } from '@/src/lib/queryClient';
import { ThemeProvider as AppThemeProvider, useAppTheme } from '@/src/theme/ThemeProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen was already hidden
});

function PreferencesSyncBridge() {
  const { session, profile, updateProfile } = useAuth();
  const { preferences, hydrated, revision, hydrateFromRemote } = useAppTheme();
  const hydratedUserIdRef = useRef<string | null>(null);
  const lastSyncedRevisionRef = useRef<number>(0);

  // Hydrate once per signed-in user when profile loads from Supabase
  useEffect(() => {
    const userId = session?.user?.id ?? null;
    if (!userId) {
      hydratedUserIdRef.current = null;
      return;
    }
    if (!hydrated || !profile) return;
    if (hydratedUserIdRef.current === userId) return;

    hydratedUserIdRef.current = userId;
    if (profile.ui_preferences && Object.keys(profile.ui_preferences).length > 0) {
      hydrateFromRemote(profile.ui_preferences).catch(() => {});
    }
  }, [session?.user?.id, profile, hydrated, hydrateFromRemote]);

  // Debounced background push to Supabase on local user changes
  useEffect(() => {
    if (!session?.user || !hydrated) return;
    if (revision === 0 || revision === lastSyncedRevisionRef.current) return;

    const targetRevision = revision;
    const timeout = setTimeout(() => {
      lastSyncedRevisionRef.current = targetRevision;
      updateProfile({ ui_preferences: preferences }).catch(() => {
        // Offline or network failure: local AsyncStorage remains authoritative
      });
    }, 600);

    return () => clearTimeout(timeout);
  }, [session?.user, hydrated, revision, preferences, updateProfile]);

  return null;
}

function RootNavigator() {
  const { session, profile, loading, profileReady } = useAuth();
  const { colors, isDark } = useAppTheme();
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded, fontError] = useFonts({
    'PlusJakartaSans-Regular': require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
    'PlusJakartaSans-Medium': require('../assets/fonts/PlusJakartaSans-Medium.ttf'),
    'PlusJakartaSans-SemiBold': require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    'PlusJakartaSans-Bold': require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
    'PlusJakartaSans-ExtraBold': require('../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
  });

  const navigationTheme: Theme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.canvas,
        card: colors.surface,
        text: colors.textPrimary,
        border: colors.borderSubtle,
        notification: colors.accent,
      },
    };
  }, [isDark, colors]);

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

    // Wait for the signed-in user's profile to resolve before choosing onboarding vs tabs
    if (!profileReady) {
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
  }, [ready, session, profileReady, profile?.onboarding_completed, segments, router]);

  if (!ready) {
    return (
      <View className="flex-1 items-center justify-center bg-obsidian">
        <ActivityIndicator size="large" color={colors.accent} />
        {(fontsLoaded || Boolean(fontError)) ? (
          <AppText weight="medium" className="mt-3 text-sm text-text-secondary">
            Cargando tu espacio fitness...
          </AppText>
        ) : null}
      </View>
    );
  }

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          animationDuration: 220,
          contentStyle: { backgroundColor: colors.canvas },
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
        <Stack.Screen name="settings" />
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
          <PreferencesSyncBridge />
          <RootNavigator />
        </AuthProvider>
      </AppThemeProvider>
    </PersistQueryClientProvider>
  );
}
