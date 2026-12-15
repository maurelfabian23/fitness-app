import { Tabs, useRouter } from 'expo-router';
import {
  ClipboardList,
  Droplets,
  Flame,
  Plus,
  Scale,
  TrendingUp,
  User,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/src/components/AppText';
import { useUpdateWater } from '@/src/features/diet/hooks';
import { toLocalISODate } from '@/src/features/diet/nutrition';

interface QuickActionItem {
  key: 'meal' | 'water' | 'weight';
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ReactNode;
}

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  onOpenQuickAdd,
}: TabBarProps & { onOpenQuickAdd: () => void }) {
  const insets = useSafeAreaInsets();

  const renderTab = (routeName: string) => {
    const routeIndex = state.routes.findIndex((r) => r.name === routeName);
    if (routeIndex === -1) return null;

    const route = state.routes[routeIndex];
    const { options } = descriptors[route.key];
    const isFocused = state.index === routeIndex;
    const color = isFocused ? '#D2FF57' : '#8E929B';
    const label = options.title ?? route.name;

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    const onLongPress = () => {
      emitter.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <Pressable
        key={route.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        onPress={onPress}
        onLongPress={onLongPress}
        className="flex-1 items-center justify-center py-1.5"
      >
        {options.tabBarIcon
          ? options.tabBarIcon({ focused: isFocused, color, size: 22 })
          : null}
        <AppText
          weight={isFocused ? 'bold' : 'medium'}
          className="mt-1 text-[11px]"
          style={{ color }}
        >
          {label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        backgroundColor: '#141519',
        borderTopColor: '#23252C',
        borderTopWidth: 1,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 8,
      }}
      className="flex-row items-center px-2"
    >
      {renderTab('index')}
      {renderTab('plans')}

      <View className="items-center justify-center px-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Registro rápido"
          onPress={onOpenQuickAdd}
          className="-mt-6 h-14 w-14 items-center justify-center rounded-full border-4 border-obsidian bg-lime-accent active:bg-lime-pressed"
        >
          <Plus size={26} color="#0D0E10" strokeWidth={2.6} />
        </Pressable>
      </View>

      {renderTab('progress')}
      {renderTab('profile')}
    </View>
  );
}

export default function TabLayout() {
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const quickWeightSeqRef = useRef(0);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const todayISO = toLocalISODate();
  const updateWaterMutation = useUpdateWater(todayISO);

  const quickActions: QuickActionItem[] = [
    {
      key: 'meal',
      title: 'Registrar comida',
      subtitle: 'Desayuno, almuerzo, cena o snack',
      badge: 'Ahora',
      icon: <Utensils size={20} color="#D2FF57" />,
    },
    {
      key: 'water',
      title: 'Añadir agua (+250 ml)',
      subtitle: 'Suma hidratación a tu objetivo diario',
      badge: '+250 ml',
      icon: <Droplets size={20} color="#60A5FA" />,
    },
    {
      key: 'weight',
      title: 'Registrar peso',
      subtitle: 'Actualiza tu evolución corporal',
      badge: 'Ahora',
      icon: <Scale size={20} color="#38BDF8" />,
    },
  ];

  const handleQuickAction = (key: QuickActionItem['key']) => {
    setQuickAddVisible(false);
    if (key === 'meal') {
      router.push({ pathname: '/food/add', params: { date: todayISO } });
      return;
    }
    if (key === 'water') {
      updateWaterMutation.mutate(250);
      return;
    }
    quickWeightSeqRef.current += 1;
    router.push({
      pathname: '/(tabs)/progress',
      params: { openWeight: String(quickWeightSeqRef.current) },
    });
  };

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
        }}
        tabBar={(props) => (
          <CustomTabBar
            {...props}
            onOpenQuickAdd={() => setQuickAddVisible(true)}
          />
        )}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Hoy',
            tabBarIcon: ({ color, size }) => <Flame size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="plans"
          options={{
            title: 'Planes',
            tabBarIcon: ({ color, size }) => (
              <ClipboardList size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="progress"
          options={{
            title: 'Progreso',
            tabBarIcon: ({ color, size }) => <TrendingUp size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Perfil',
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        />
      </Tabs>

      <Modal
        visible={quickAddVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setQuickAddVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/75">
          <Pressable
            className="flex-1"
            onPress={() => setQuickAddVisible(false)}
          />
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
            className="rounded-t-[32px] border-t border-border-subtle bg-surface px-5 pt-5"
          >
            <View className="mb-4 self-center h-1 w-10 rounded-full bg-border-subtle" />
            <View className="mb-4 flex-row items-center justify-between">
              <View>
                <AppText weight="bold" className="text-xl text-white">
                  Registro rápido
                </AppText>
                <AppText className="mt-0.5 text-xs text-text-secondary">
                  Elige qué deseas registrar hoy
                </AppText>
              </View>
              <Pressable
                onPress={() => setQuickAddVisible(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-surface-elevated"
              >
                <X size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <View className="gap-3">
              {quickActions.map((action) => (
                <Pressable
                  key={action.key}
                  onPress={() => handleQuickAction(action.key)}
                  className="flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface-elevated p-4 active:bg-border-subtle"
                >
                  <View className="flex-row items-center gap-3.5">
                    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-surface">
                      {action.icon}
                    </View>
                    <View>
                      <AppText weight="semibold" className="text-sm text-white">
                        {action.title}
                      </AppText>
                      <AppText className="mt-0.5 text-xs text-text-secondary">
                        {action.subtitle}
                      </AppText>
                    </View>
                  </View>
                  <View className="rounded-full bg-lime-accent/15 px-2.5 py-1">
                    <AppText weight="semibold" className="text-[11px] text-lime-accent">
                      {action.badge}
                    </AppText>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
