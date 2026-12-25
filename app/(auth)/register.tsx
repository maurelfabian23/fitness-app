import { Link } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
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

export default function RegisterScreen() {
  const { colors } = useAppTheme();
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
          'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.'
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
    <Screen keyboardAvoiding animateEntrance contentClassName="flex-grow justify-center pb-8">
      <View className="mb-8 items-center">
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-lime-accent">
          <UserPlus size={28} color={colors.onAccent} />
        </View>
        <AppText weight="extrabold" className="text-3xl text-text-primary">
          Crea tu cuenta
        </AppText>
        <AppText className="mt-1.5 text-center text-sm text-text-secondary">
          Empieza a registrar tus comidas y metas en minutos
        </AppText>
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
          <View className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
            <AppText weight="medium" className="text-xs text-rose-600 dark:text-rose-400">
              {errorMsg}
            </AppText>
          </View>
        ) : null}

        {infoMsg ? (
          <View className="rounded-2xl border border-lime-accent/30 bg-lime-accent/10 p-3">
            <AppText weight="medium" className="text-xs text-accent-fg">
              {infoMsg}
            </AppText>
          </View>
        ) : null}

        <Button
          title="Registrarme"
          onPress={handleRegister}
          loading={submitting}
          className="mt-1"
        />
      </Card>

      <View className="mt-6 flex-row items-center justify-center gap-1.5">
        <AppText className="text-sm text-text-secondary">¿Ya tienes cuenta?</AppText>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <AppText weight="bold" className="text-sm text-accent-fg">
              Inicia sesión
            </AppText>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}
