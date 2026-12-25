import { Link } from 'expo-router';
import { Flame } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/src/components/AppText';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { Screen } from '@/src/components/Screen';
import { SetupBanner } from '@/src/components/SetupBanner';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { useAppTheme } from '@/src/theme/ThemeProvider';

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const { signIn, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No pudimos iniciar sesión. Intenta de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen keyboardAvoiding animateEntrance contentClassName="flex-grow justify-center pb-8">
      <View className="mb-8 items-center">
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-lime-accent">
          <Flame size={30} color={colors.onAccent} />
        </View>
        <AppText weight="extrabold" className="text-3xl text-text-primary">
          Inicia sesión
        </AppText>
        <AppText className="mt-1.5 text-center text-sm text-text-secondary">
          Controla tus dietas, macros y metas diarias
        </AppText>
      </View>

      {!isConfigured ? <SetupBanner /> : null}

      <Card className="gap-4">
        <Input
          label="Correo electrónico"
          placeholder="tu@correo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />

        <Input
          label="Contraseña"
          placeholder="••••••••"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {errorMsg ? (
          <View className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
            <AppText weight="medium" className="text-xs text-rose-600 dark:text-rose-400">
              {errorMsg}
            </AppText>
          </View>
        ) : null}

        <Button
          title="Iniciar sesión"
          onPress={handleLogin}
          loading={submitting}
          className="mt-1"
        />
      </Card>

      <View className="mt-6 flex-row items-center justify-center gap-1.5">
        <AppText className="text-sm text-text-secondary">
          ¿Aún no tienes cuenta?
        </AppText>
        <Link href="/(auth)/register" asChild>
          <Pressable>
            <AppText weight="bold" className="text-sm text-accent-fg">
              Crear cuenta
            </AppText>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}
