import { Link } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { Screen } from '@/src/components/Screen';
import { SetupBanner } from '@/src/components/SetupBanner';
import { useAuth } from '@/src/features/auth/AuthProvider';

export default function RegisterScreen() {
  const { signUp, isConfigured } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!fullName.trim()) {
      setErrorMsg('Ingresa tu nombre para personalizar tu perfil.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp(email, password, fullName);
      if (result.needsEmailConfirmation) {
        setInfoMsg(
          '¡Cuenta creada! Revisa tu correo para confirmar tu cuenta y luego inicia sesión.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No pudimos crear tu cuenta. Intenta de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen keyboardAvoiding className="flex-grow justify-center">
      <View className="mb-6 items-center">
        <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 dark:bg-emerald-500">
          <UserPlus size={28} color="#ffffff" />
        </View>
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Crea tu cuenta
        </Text>
        <Text className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400">
          Empieza a registrar tus comidas y metas en minutos
        </Text>
      </View>

      {!isConfigured ? <SetupBanner /> : null}

      <Card className="gap-4">
        <Input
          label="Nombre completo"
          placeholder="Ej. Fabián Maurel"
          value={fullName}
          onChangeText={setFullName}
        />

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
          placeholder="Mínimo 6 caracteres"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Input
          label="Confirmar contraseña"
          placeholder="Repite tu contraseña"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {errorMsg ? (
          <View className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/50">
            <Text className="text-xs font-medium text-rose-700 dark:text-rose-300">
              {errorMsg}
            </Text>
          </View>
        ) : null}

        {infoMsg ? (
          <View className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/50">
            <Text className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {infoMsg}
            </Text>
          </View>
        ) : null}

        <Button title="Registrarme" onPress={handleRegister} loading={submitting} />
      </Card>

      <View className="mt-5 flex-row items-center justify-center gap-1">
        <Text className="text-sm text-slate-600 dark:text-slate-400">
          ¿Ya tienes cuenta?
        </Text>
        <Link href="/(auth)/login" asChild>
          <Text className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            Inicia sesión
          </Text>
        </Link>
      </View>
    </Screen>
  );
}
