import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Clock,
  Droplets,
  Dumbbell,
  Plus,
  Scale,
  Trash2,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Switch,
  View,
} from 'react-native';

import { AppText } from '@/src/components/AppText';
import { BentoModal } from '@/src/components/BentoModal';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Input } from '@/src/components/Input';
import { ScalePressable } from '@/src/components/Motion';
import { Screen } from '@/src/components/Screen';
import {
  useCreateReminder,
  useDeleteReminder,
  useReminders,
  useToggleReminder,
} from '@/src/features/reminders/hooks';
import { REMINDER_TYPE_LABELS } from '@/src/features/reminders/types';
import { hapticSuccess } from '@/src/lib/haptics';
import { useAppTheme } from '@/src/theme/ThemeProvider';
import type { ReminderType } from '@/src/types/database';

const TYPE_OPTIONS: { type: ReminderType; defaultTitle: string }[] = [
  { type: 'meal', defaultTitle: 'Registrar comida' },
  { type: 'water', defaultTitle: 'Tomar un vaso de agua' },
  { type: 'weight', defaultTitle: 'Pesarse en ayunas' },
  { type: 'workout', defaultTitle: 'Hora de entrenar' },
];

const WEEKDAYS = [
  { iso: 1, short: 'L' },
  { iso: 2, short: 'M' },
  { iso: 3, short: 'X' },
  { iso: 4, short: 'J' },
  { iso: 5, short: 'V' },
  { iso: 6, short: 'S' },
  { iso: 7, short: 'D' },
] as const;

const TIME_PRESETS = ['08:00', '13:00', '16:00', '20:00'] as const;

function renderTypeIcon(
  type: ReminderType,
  palette: { accentFg: string; water: string; protein: string; carbs: string }
) {
  switch (type) {
    case 'meal':
      return <Utensils size={18} color={palette.accentFg} />;
    case 'water':
      return <Droplets size={18} color={palette.water} />;
    case 'weight':
      return <Scale size={18} color={palette.protein} />;
    case 'workout':
      return <Dumbbell size={18} color={palette.carbs} />;
  }
}

export default function RemindersScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();

  const remindersQuery = useReminders();
  const createMutation = useCreateReminder();
  const toggleMutation = useToggleReminder();
  const deleteMutation = useDeleteReminder();

  const [modalVisible, setModalVisible] = useState(false);
  const [type, setType] = useState<ReminderType>('meal');
  const [title, setTitle] = useState('Registrar comida');
  const [timeLocal, setTimeLocal] = useState('13:00');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [formError, setFormError] = useState<string | null>(null);

  const openNewModal = () => {
    setType('meal');
    setTitle('Registrar comida');
    setTimeLocal('13:00');
    setDays([1, 2, 3, 4, 5, 6, 7]);
    setFormError(null);
    setModalVisible(true);
  };

  const handleSelectType = (nextType: ReminderType, defaultTitle: string) => {
    const prevDefault =
      TYPE_OPTIONS.find((opt) => opt.type === type)?.defaultTitle ?? '';
    setType(nextType);
    if (!title.trim() || title === prevDefault) {
      setTitle(defaultTitle);
    }
  };

  const toggleDay = (iso: number) => {
    setDays((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    );
  };

  const handleCreate = async () => {
    setFormError(null);
    try {
      await createMutation.mutateAsync({
        type,
        title,
        time_local: timeLocal,
        days_of_week: days,
      });
      hapticSuccess();
      setModalVisible(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No pudimos crear el recordatorio.'
      );
    }
  };

  const formatDaysSummary = (dayNums: number[]) => {
    if (dayNums.length === 7) return 'Todos los días';
    return WEEKDAYS.filter((w) => dayNums.includes(w.iso))
      .map((w) => w.short)
      .join(' ');
  };

  return (
    <Screen
      animateEntrance
      contentClassName="pb-12"
      refreshControl={
        <RefreshControl
          refreshing={remindersQuery.isRefetching}
          onRefresh={() => {
            void remindersQuery.refetch();
          }}
          tintColor={colors.accentFg}
          colors={[colors.accentFg]}
        />
      }
    >
      <View className="mb-5 flex-row items-center justify-between gap-3">
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full border border-border-subtle bg-surface"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </ScalePressable>
        <View className="flex-1">
          <AppText weight="extrabold" className="text-xl text-text-primary">
            Recordatorios
          </AppText>
          <AppText className="text-xs text-text-secondary">
            Alertas locales de comidas, agua y pesaje
          </AppText>
        </View>
        <ScalePressable
          accessibilityRole="button"
          onPress={openNewModal}
          className="h-11 flex-row items-center gap-1.5 rounded-full bg-lime-accent px-4 active:bg-lime-pressed"
        >
          <Plus size={17} color={colors.onAccent} strokeWidth={2.5} />
          <AppText weight="bold" className="text-xs text-on-accent">
            Nuevo
          </AppText>
        </ScalePressable>
      </View>

      <Card className="mb-5 flex-row items-start gap-3">
        <Bell size={18} color={colors.carbs} />
        <View className="flex-1">
          <AppText weight="semibold" className="text-xs text-text-primary">
            Notificaciones locales
          </AppText>
          <AppText className="mt-0.5 text-[11px] leading-4 text-text-secondary">
            Tus horarios se guardan en tu cuenta y se programan en el dispositivo. En
            Android con Expo Go algunas alarmas requieren Development Build en v1.1.
          </AppText>
        </View>
      </Card>

      {remindersQuery.isLoading ? (
        <View className="items-center py-12">
          <ActivityIndicator size="small" color={colors.accentFg} />
        </View>
      ) : remindersQuery.isError ? (
        <Card className="items-center gap-3 py-8">
          <AppText weight="bold" className="text-center text-base text-text-primary">
            No pudimos cargar tus recordatorios
          </AppText>
          <AppText className="text-center text-xs text-rose-600 dark:text-rose-400">
            Revisa tu conexión e intenta de nuevo.
          </AppText>
          <Button
            className="mt-1 w-full"
            variant="secondary"
            title="Reintentar"
            onPress={() => remindersQuery.refetch()}
          />
        </Card>
      ) : (remindersQuery.data?.length ?? 0) === 0 ? (
        <Card className="items-center py-10">
          <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-lime-accent/15">
            <Clock size={26} color={colors.accentFg} />
          </View>
          <AppText weight="bold" className="text-center text-lg text-text-primary">
            Sin recordatorios configurados
          </AppText>
          <AppText className="mt-2 px-4 text-center text-xs leading-5 text-text-secondary">
            Crea alertas para no olvidar tomar agua, registrar tus comidas o pesarte
            por la mañana.
          </AppText>
          <Button
            className="mt-5 w-full"
            title="Crear mi primer recordatorio"
            onPress={openNewModal}
          />
        </Card>
      ) : (
        <View className="gap-3">
          {remindersQuery.data?.map((reminder) => (
            <Card key={reminder.id} className="gap-3">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row flex-1 items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-surface-elevated">
                    {renderTypeIcon(reminder.type, colors)}
                  </View>
                  <View className="flex-1">
                    <AppText
                      weight="bold"
                      numberOfLines={1}
                      className={`text-sm ${
                        reminder.is_enabled ? 'text-text-primary' : 'text-text-muted'
                      }`}
                    >
                      {reminder.title}
                    </AppText>
                    <AppText tabular className="mt-0.5 text-xs text-text-secondary">
                      {reminder.time_local} · {REMINDER_TYPE_LABELS[reminder.type]} ·{' '}
                      {formatDaysSummary(reminder.days_of_week)}
                    </AppText>
                  </View>
                </View>

                <View className="flex-row items-center gap-2">
                  <Switch
                    value={reminder.is_enabled}
                    disabled={toggleMutation.isPending}
                    onValueChange={(next) =>
                      toggleMutation.mutate({ reminder, nextEnabled: next })
                    }
                    trackColor={{ false: colors.borderSubtle, true: colors.accent }}
                    thumbColor={reminder.is_enabled ? colors.onAccent : colors.textSecondary}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar recordatorio ${reminder.title}`}
                    hitSlop={8}
                    disabled={deleteMutation.isPending}
                    onPress={() => deleteMutation.mutate(reminder)}
                    className="h-9 w-9 items-center justify-center rounded-full active:bg-rose-500/15"
                  >
                    <Trash2 size={15} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}

      {/* Create Reminder Modal */}
      <BentoModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      >
        <View className="mb-4 flex-row items-center justify-between">
          <AppText weight="bold" className="text-xl text-text-primary">
            Nuevo recordatorio
          </AppText>
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de recordatorio"
            hitSlop={8}
            onPress={() => setModalVisible(false)}
            className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
          >
            <X size={18} color={colors.textPrimary} />
          </ScalePressable>
        </View>

        <View className="gap-4">
          <View className="flex-row flex-wrap gap-2">
            {TYPE_OPTIONS.map((opt) => {
              const active = type === opt.type;
              return (
                <ScalePressable
                  key={opt.type}
                  haptic="selection"
                  onPress={() => handleSelectType(opt.type, opt.defaultTitle)}
                  className={`rounded-full border px-3.5 py-2 ${
                    active
                      ? 'border-lime-accent bg-lime-accent/15'
                      : 'border-border-subtle bg-surface-elevated'
                  }`}
                >
                  <AppText
                    weight={active ? 'bold' : 'medium'}
                    className={`text-xs ${
                      active ? 'text-accent-fg' : 'text-text-secondary'
                    }`}
                  >
                    {REMINDER_TYPE_LABELS[opt.type]}
                  </AppText>
                </ScalePressable>
              );
            })}
          </View>

          <Input
            label="Título"
            value={title}
            onChangeText={setTitle}
            placeholder="Ej. Tomar 500 ml de agua"
          />

          <View className="gap-2">
            <Input
              label="Hora (HH:mm, formato 24h)"
              tabular
              value={timeLocal}
              onChangeText={setTimeLocal}
              placeholder="13:00"
              maxLength={5}
            />
            <View className="flex-row gap-2">
              {TIME_PRESETS.map((preset) => {
                const active = timeLocal === preset;
                return (
                  <ScalePressable
                    key={preset}
                    haptic="selection"
                    onPress={() => setTimeLocal(preset)}
                    className={`rounded-full border px-3 py-1.5 ${
                      active
                        ? 'border-lime-accent bg-lime-accent/15'
                        : 'border-border-subtle bg-surface-elevated'
                    }`}
                  >
                    <AppText
                      weight="semibold"
                      tabular
                      className={`text-xs ${
                        active ? 'text-accent-fg' : 'text-text-secondary'
                      }`}
                    >
                      {preset}
                    </AppText>
                  </ScalePressable>
                );
              })}
            </View>
          </View>

          <View className="gap-2">
            <AppText weight="medium" className="text-xs text-text-secondary">
              Días activos
            </AppText>
            <View className="flex-row justify-between gap-1.5">
              {WEEKDAYS.map((day) => {
                const active = days.includes(day.iso);
                return (
                  <ScalePressable
                    key={day.iso}
                    containerClassName="flex-1"
                    haptic="selection"
                    onPress={() => toggleDay(day.iso)}
                    className={`h-10 items-center justify-center rounded-full border ${
                      active
                        ? 'border-lime-accent bg-lime-accent'
                        : 'border-border-subtle bg-surface-elevated'
                    }`}
                  >
                    <AppText
                      weight="bold"
                      className={`text-xs ${
                        active ? 'text-on-accent' : 'text-text-secondary'
                      }`}
                    >
                      {day.short}
                    </AppText>
                  </ScalePressable>
                );
              })}
            </View>
          </View>

          {formError ? (
            <AppText className="text-xs text-rose-600 dark:text-rose-400">
              {formError}
            </AppText>
          ) : null}

          <Button
            title="Guardar recordatorio"
            onPress={handleCreate}
            loading={createMutation.isPending}
          />
        </View>
      </BentoModal>
    </Screen>
  );
}
