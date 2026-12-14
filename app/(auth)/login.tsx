import { Link } from 'expo-router';
import { Flame } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { Screen } from '@/src/components/Screen';
import { SetupBanner } from '@/src/components/SetupBanner';
import { useAuth } from '@/src/features/auth/AuthProvider';

export default function LoginScreen() {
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
    <Screen keyboardAvoiding className="flex-grow justify-center">
      <View className="mb-6 items-center">
        <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 dark:bg-emerald-500">
          <Flame size={28} color="#ffffff" />
        </View>
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Bienvenido de nuevo
        </Text>
        <Text className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400">
          Controla tus dietas, macros y metas diarias
        </Text>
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
          <View className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/50">
            <Text className="text-xs font-medium text-rose-700 dark:text-rose-300">
              {errorMsg}
            </Text>
          </View>
        ) : null}

        <Button title="Iniciar sesión" onPress={handleLogin} loading={submitting} />
      </Card>

      <View className="mt-5 flex-row items-center justify-center gap-1">
        <Text className="text-sm text-slate-600 dark:text-slate-400">
          ¿Aún no tienes cuenta?
        </Text>
        <Link href="/(auth)/register" asChild>
          <Text className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            Crear cuenta
          </Text>
        </Link>
      </View>
    </Screen>
  );
}
