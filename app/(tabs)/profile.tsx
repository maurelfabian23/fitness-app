import { Bell, Moon, RefreshCw, Sun } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { Screen } from '@/src/components/Screen';
import { SectionHeader } from '@/src/components/SectionHeader';
import { useAuth } from '@/src/features/auth/AuthProvider';
import { calculateNutritionTargets } from '@/src/features/goals/calculator';
import { type ThemeMode, useAppTheme } from '@/src/theme/ThemeProvider';

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: 'Sistema' },
  { mode: 'light', label: 'Claro' },
  { mode: 'dark', label: 'Oscuro' },
];

export default function ProfileScreen() {
  const { user, profile, updateProfile, signOut } = useAuth();
  const { themeMode, setThemeMode, resolvedScheme } = useAppTheme();

  const [kcal, setKcal] = useState(String(profile?.kcal_target ?? 2000));
  const [protein, setProtein] = useState(String(profile?.protein_target_g ?? 150));
  const [carbs, setCarbs] = useState(String(profile?.carbs_target_g ?? 200));
  const [fat, setFat] = useState(String(profile?.fat_target_g ?? 65));
  const [water, setWater] = useState(String(profile?.water_target_ml ?? 2500));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setKcal(String(profile.kcal_target ?? 2000));
    setProtein(String(profile.protein_target_g ?? 150));
    setCarbs(String(profile.carbs_target_g ?? 200));
    setFat(String(profile.fat_target_g ?? 65));
    setWater(String(profile.water_target_ml ?? 2500));
  }, [profile]);

  const handleRecalculate = () => {
    setFeedback(null);
    setErrorMsg(null);
    const birthYear = profile?.birth_date
      ? Number(profile.birth_date.slice(0, 4))
      : new Date().getFullYear() - 28;
    const age = Math.min(100, Math.max(14, new Date().getFullYear() - birthYear));

    const recalculated = calculateNutritionTargets({
      sex: profile?.sex ?? 'male',
      age,
      weightKg: 75,
      heightCm: Number(profile?.height_cm ?? 175),
      activityLevel: profile?.activity_level ?? 'moderate',
      goalType: profile?.goal_type ?? 'maintain',
    });

    setKcal(String(recalculated.kcalTarget));
    setProtein(String(recalculated.proteinTargetG));
    setCarbs(String(recalculated.carbsTargetG));
    setFat(String(recalculated.fatTargetG));
    setWater(String(recalculated.waterTargetMl));
    setFeedback('Valores recalculados (usa 75 kg base si aún no registras otro peso). Pulsa Guardar para aplicar.');
  };

  const handleSaveTargets = async () => {
    setFeedback(null);
    setErrorMsg(null);
    const kcalNum = Number(kcal);
    if (!Number.isFinite(kcalNum) || kcalNum < 800) {
      setErrorMsg('Las calorías deben ser al menos 800 kcal.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        kcal_target: Math.round(kcalNum),
        protein_target_g: Math.max(0, Math.round(Number(protein) || 0)),
        carbs_target_g: Math.max(0, Math.round(Number(carbs) || 0)),
        fat_target_g: Math.max(0, Math.round(Number(fat) || 0)),
        water_target_ml: Math.max(500, Math.round(Number(water) || 2500)),
      });
      setFeedback('Metas actualizadas correctamente.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar metas.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen keyboardAvoiding>
      <View className="mb-4">
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Perfil y Ajustes
        </Text>
        <Text className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {profile?.full_name || 'Usuario'} · {user?.email}
        </Text>
      </View>

      <SectionHeader
        title="Metas nutricionales"
        rightSlot={
          <Pressable
            onPress={handleRecalculate}
            className="flex-row items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 dark:bg-emerald-950/60"
          >
            <RefreshCw size={13} color="#10b981" />
            <Text className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              Recalcular
            </Text>
          </Pressable>
        }
      />

      <Card className="mb-5 gap-3">
        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Calorías (kcal)"
            keyboardType="numeric"
            value={kcal}
            onChangeText={setKcal}
          />
          <Input
            containerClassName="flex-1"
            label="Agua (ml)"
            keyboardType="numeric"
            value={water}
            onChangeText={setWater}
          />
        </View>

        <View className="flex-row gap-3">
          <Input
            containerClassName="flex-1"
            label="Proteína (g)"
            keyboardType="numeric"
            value={protein}
            onChangeText={setProtein}
          />
          <Input
            containerClassName="flex-1"
            label="Carbs (g)"
            keyboardType="numeric"
            value={carbs}
            onChangeText={setCarbs}
          />
          <Input
            containerClassName="flex-1"
            label="Grasas (g)"
            keyboardType="numeric"
            value={fat}
            onChangeText={setFat}
          />
        </View>

        {errorMsg ? (
          <Text className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </Text>
        ) : null}
        {feedback ? (
          <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {feedback}
          </Text>
        ) : null}

        <Button title="Guardar metas" onPress={handleSaveTargets} loading={saving} />
      </Card>

      <SectionHeader title="Apariencia" subtitle="Elige cómo se ve la aplicación" />
      <Card className="mb-5 gap-3">
        <View className="flex-row items-center gap-2">
          {resolvedScheme === 'dark' ? (
            <Moon size={18} color="#34d399" />
          ) : (
            <Sun size={18} color="#059669" />
          )}
          <Text className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Tema actual: {resolvedScheme === 'dark' ? 'Oscuro' : 'Claro'}
          </Text>
        </View>

        <View className="flex-row gap-2">
          {THEME_OPTIONS.map((opt) => {
            const active = themeMode === opt.mode;
            return (
              <Pressable
                key={opt.mode}
                onPress={() => setThemeMode(opt.mode)}
                className={`flex-1 items-center rounded-xl border py-2.5 ${
                  active
                    ? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/50'
                    : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <SectionHeader title="Recordatorios" />
      <Card className="mb-6 flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950">
          <Bell size={20} color="#f59e0b" />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Comidas, agua y pesaje
          </Text>
          <Text className="text-xs text-slate-500 dark:text-slate-400">
            Configuración de alertas locales disponible en el Sprint 4.
          </Text>
        </View>
      </Card>

      <Button title="Cerrar sesión" variant="outline" onPress={signOut} />
    </Screen>
  );
}
