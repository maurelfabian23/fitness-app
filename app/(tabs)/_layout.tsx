import { Tabs, useRouter } from 'expo-router';
import {
  Camera,
  ClipboardList,
  Droplets,
  Flame,
  Plus,
  Scale,
  TrendingUp,
  User,
  Utensils,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import Animated, {
  interpolate,
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/src/components/AppText';
import { ScalePressable } from '@/src/components/Motion';
import { useUpdateWater } from '@/src/features/diet/hooks';
import { toLocalISODate } from '@/src/features/diet/nutrition';
import { hapticLight, hapticMedium, hapticSelection, hapticSuccess } from '@/src/lib/haptics';
import {
  EASE_OUT_ORGANIC,
  MOTION_DURATIONS,
  SPRING_ORGANIC,
  SPRING_SNAPPY,
} from '@/src/lib/motion';
import { useAppTheme } from '@/src/theme/ThemeProvider';

interface QuickActionItem {
  key: 'scan' | 'meal' | 'water' | 'weight';
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ReactNode;
}

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface TabBarButtonProps {
  label: string;
  isFocused: boolean;
  accessibilityLabel?: string;
  icon: React.ReactNode;
  onPress: () => void;
  onLongPress: () => void;
}

function TabBarButton({
  label,
  isFocused,
  accessibilityLabel,
  icon,
  onPress,
  onLongPress,
}: TabBarButtonProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const focusProgress = useSharedValue(isFocused ? 1 : 0);
  const pressScale = useSharedValue(1);
  const color = isFocused ? colors.accentFg : colors.textSecondary;

  useEffect(() => {
    if (reducedMotion) {
      focusProgress.value = isFocused ? 1 : 0;
      return;
    }
    focusProgress.value = withSpring(isFocused ? 1 : 0, SPRING_ORGANIC);
  }, [focusProgress, isFocused, reducedMotion]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(focusProgress.value, [0, 1], [1, 1.1]) * pressScale.value },
    ],
  }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: focusProgress.value,
    transform: [{ scaleX: interpolate(focusProgress.value, [0, 1], [0.4, 1]) }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        if (!isFocused) {
          hapticSelection();
        }
        onPress();
      }}
      onPressIn={() => {
        if (!reducedMotion) {
          pressScale.set(withSpring(0.92, SPRING_SNAPPY));
        }
      }}
      onPressOut={() => {
        if (!reducedMotion) {
          pressScale.set(withSpring(1, SPRING_SNAPPY));
        }
      }}
      onLongPress={onLongPress}
      className="flex-1 items-center justify-center py-1"
    >
      <View className="relative items-center justify-center px-3 py-1">
        <Animated.View
          style={pillStyle}
          className="absolute inset-0 rounded-full bg-lime-accent/15"
        />
        <Animated.View style={iconStyle}>{icon}</Animated.View>
      </View>
      <AppText
        weight={isFocused ? 'bold' : 'medium'}
        className="mt-0.5 text-[11px]"
        style={{ color }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  quickAddVisible,
  onOpenQuickAdd,
}: TabBarProps & {
  quickAddVisible: boolean;
  onOpenQuickAdd: () => void;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const fabScale = useSharedValue(1);
  const fabOpenProgress = useSharedValue(quickAddVisible ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      fabOpenProgress.value = quickAddVisible ? 1 : 0;
      return;
    }
    fabOpenProgress.value = withSpring(quickAddVisible ? 1 : 0, SPRING_ORGANIC);
  }, [fabOpenProgress, quickAddVisible, reducedMotion]);

  const fabContainerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const fabIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(fabOpenProgress.value, [0, 1], [0, 45])}deg` }],
  }));

  const renderTab = (routeName: string) => {
    const routeIndex = state.routes.findIndex((r) => r.name === routeName);
    if (routeIndex === -1) return null;

    const route = state.routes[routeIndex];
    const { options } = descriptors[route.key];
    const isFocused = state.index === routeIndex;
    const color = isFocused ? colors.accentFg : colors.textSecondary;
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
      <TabBarButton
        key={route.key}
        label={label}
        isFocused={isFocused}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        icon={
          options.tabBarIcon
            ? options.tabBarIcon({ focused: isFocused, color, size: 22 })
            : null
        }
        onPress={onPress}
        onLongPress={onLongPress}
      />
    );
  };

  return (
    <View
      style={{
        backgroundColor: colors.tabBarBg,
        borderTopColor: colors.tabBarBorder,
        borderTopWidth: 1,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingTop: 8,
      }}
      className="flex-row items-center px-2"
    >
      {renderTab('index')}
      {renderTab('plans')}

      <View className="items-center justify-center px-2">
        <Animated.View style={fabContainerStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Registro rápido"
            onPress={() => {
              hapticMedium();
              onOpenQuickAdd();
            }}
            onPressIn={() => {
              if (!reducedMotion) {
                fabScale.set(withSpring(0.91, SPRING_SNAPPY));
              }
            }}
            onPressOut={() => {
              if (!reducedMotion) {
                fabScale.set(withSpring(1, SPRING_SNAPPY));
              }
            }}
            className="-mt-6 h-14 w-14 items-center justify-center rounded-full border-4 border-obsidian bg-lime-accent active:bg-lime-pressed"
          >
            <Animated.View style={fabIconStyle}>
              <Plus size={26} color={colors.onAccent} strokeWidth={2.6} />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </View>

      {renderTab('progress')}
      {renderTab('profile')}
    </View>
  );
}

interface QuickActionRowProps {
  action: QuickActionItem;
  progress: SharedValue<number>;
  onSelect: (key: QuickActionItem['key']) => void;
}

function QuickActionRow({ action, progress, onSelect }: QuickActionRowProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.4, 1], [0, 0.9, 1]),
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [28, 0]) },
      { scale: interpolate(progress.value, [0, 1], [0.88, 1]) },
    ],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <ScalePressable
        haptic="none"
        onPress={() => onSelect(action.key)}
        className="flex-row items-center justify-between rounded-2xl border border-border-subtle bg-surface p-4 active:bg-surface-elevated"
      >
        <View className="flex-row items-center gap-3.5">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-surface-elevated">
            {action.icon}
          </View>
          <View>
            <AppText weight="semibold" className="text-sm text-text-primary">
              {action.title}
            </AppText>
            <AppText className="mt-0.5 text-xs text-text-secondary">
              {action.subtitle}
            </AppText>
          </View>
        </View>
        <View className="rounded-full bg-lime-accent/15 px-2.5 py-1">
          <AppText weight="semibold" className="text-[11px] text-accent-fg">
            {action.badge}
          </AppText>
        </View>
      </ScalePressable>
    </Animated.View>
  );
}

interface QuickAddFloatingMenuProps {
  visible: boolean;
  actions: QuickActionItem[];
  onClose: () => void;
  onSelect: (key: QuickActionItem['key']) => void;
}

function QuickAddFloatingMenu({
  visible,
  actions,
  onClose,
  onSelect,
}: QuickAddFloatingMenuProps) {
  const { colors, themeVars } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [rendered, setRendered] = useState(visible);

  if (visible && !rendered) {
    setRendered(true);
  }

  const backdropOpacity = useSharedValue(0);
  const fabProgress = useSharedValue(0);
  const item0 = useSharedValue(0);
  const item1 = useSharedValue(0);
  const item2 = useSharedValue(0);
  const item3 = useSharedValue(0);
  const itemProgresses = [item0, item1, item2, item3];

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        backdropOpacity.set(1);
        fabProgress.set(1);
        item0.set(1);
        item1.set(1);
        item2.set(1);
        item3.set(1);
        return;
      }

      backdropOpacity.set(0);
      fabProgress.set(0);
      item0.set(0);
      item1.set(0);
      item2.set(0);
      item3.set(0);

      backdropOpacity.set(
        withTiming(1, {
          duration: MOTION_DURATIONS.fast + 20,
          easing: EASE_OUT_ORGANIC,
        })
      );
      fabProgress.set(withSpring(1, SPRING_ORGANIC));

      // Bloom upward from the "+" button: bottom item first, top item last
      item3.set(withDelay(0, withSpring(1, SPRING_ORGANIC)));
      item2.set(withDelay(35, withSpring(1, SPRING_ORGANIC)));
      item1.set(withDelay(70, withSpring(1, SPRING_ORGANIC)));
      item0.set(withDelay(105, withSpring(1, SPRING_ORGANIC)));
      return;
    }

    if (!rendered) return;

    if (reducedMotion) {
      backdropOpacity.set(0);
      fabProgress.set(0);
      item0.set(0);
      item1.set(0);
      item2.set(0);
      item3.set(
        withTiming(0, { duration: 0 }, (finished) => {
          if (finished) {
            runOnJS(setRendered)(false);
          }
        })
      );
      return;
    }

    backdropOpacity.set(
      withTiming(0, {
        duration: MOTION_DURATIONS.fast,
        easing: EASE_OUT_ORGANIC,
      })
    );
    fabProgress.set(
      withTiming(0, {
        duration: MOTION_DURATIONS.fast,
        easing: EASE_OUT_ORGANIC,
      })
    );
    item0.set(withTiming(0, { duration: 100, easing: EASE_OUT_ORGANIC }));
    item1.set(withTiming(0, { duration: 120, easing: EASE_OUT_ORGANIC }));
    item2.set(withTiming(0, { duration: 140, easing: EASE_OUT_ORGANIC }));
    item3.set(
      withTiming(
        0,
        { duration: MOTION_DURATIONS.fast, easing: EASE_OUT_ORGANIC },
        (finished) => {
          if (finished) {
            runOnJS(setRendered)(false);
          }
        }
      )
    );
  }, [backdropOpacity, fabProgress, item0, item1, item2, item3, reducedMotion, rendered, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const closeIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(fabProgress.value, [0, 1], [0, 45])}deg` }],
  }));

  const closeFabStyle = useAnimatedStyle(() => ({
    opacity: interpolate(fabProgress.value, [0, 0.25, 1], [0, 1, 1]),
    transform: [{ scale: interpolate(fabProgress.value, [0, 1], [0.9, 1]) }],
  }));

  if (!rendered) return null;

  const bottomPadding = Math.max(insets.bottom, 10);

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={themeVars} className="flex-1 justify-end">
        <Animated.View
          style={backdropStyle}
          className="absolute inset-0 bg-black/75"
        >
          <Pressable className="flex-1" onPress={onClose} />
        </Animated.View>

        <View
          pointerEvents="box-none"
          style={{ paddingBottom: bottomPadding + 16 }}
          className="items-center px-5"
        >
          <View className="mb-5 w-full max-w-[360px] gap-2.5">
            {actions.map((action, idx) => (
              <QuickActionRow
                key={action.key}
                action={action}
                progress={itemProgresses[idx] ?? item2}
                onSelect={onSelect}
              />
            ))}
          </View>

          <Animated.View style={closeFabStyle}>
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar registro rápido"
              haptic="light"
              scaleTo={0.91}
              onPress={onClose}
              className="h-14 w-14 items-center justify-center rounded-full border-4 border-obsidian bg-lime-accent active:bg-lime-pressed"
            >
              <Animated.View style={closeIconStyle}>
                <Plus size={26} color={colors.onAccent} strokeWidth={2.6} />
              </Animated.View>
            </ScalePressable>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

export default function TabLayout() {
  const { colors } = useAppTheme();
  const [quickAddVisible, setQuickAddVisible] = useState(false);
  const quickWeightSeqRef = useRef(0);
  const router = useRouter();
  const todayISO = toLocalISODate();
  const updateWaterMutation = useUpdateWater(todayISO);

  const quickActions: QuickActionItem[] = [
    {
      key: 'scan',
      title: 'Escanear comida con IA',
      subtitle: 'Calcula calorías y macros desde una foto',
      badge: 'IA',
      icon: <Camera size={20} color={colors.accentFg} />,
    },
    {
      key: 'meal',
      title: 'Registrar comida',
      subtitle: 'Desayuno, almuerzo, cena o snack',
      badge: 'Ahora',
      icon: <Utensils size={20} color={colors.accentFg} />,
    },
    {
      key: 'water',
      title: 'Añadir agua (+250 ml)',
      subtitle: 'Suma hidratación a tu objetivo diario',
      badge: '+250 ml',
      icon: <Droplets size={20} color={colors.water} />,
    },
    {
      key: 'weight',
      title: 'Registrar peso',
      subtitle: 'Actualiza tu evolución corporal',
      badge: 'Ahora',
      icon: <Scale size={20} color={colors.protein} />,
    },
  ];

  const handleQuickAction = (key: QuickActionItem['key']) => {
    setQuickAddVisible(false);
    if (key === 'scan') {
      hapticLight();
      router.push({
        pathname: '/food/scan',
        params: { date: todayISO, initialMode: 'daily' },
      });
      return;
    }
    if (key === 'meal') {
      hapticLight();
      router.push({ pathname: '/food/add', params: { date: todayISO } });
      return;
    }
    if (key === 'water') {
      hapticSuccess();
      updateWaterMutation.mutate(250);
      return;
    }
    hapticLight();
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
          animation: 'fade',
        }}
        tabBar={(props) => (
          <CustomTabBar
            {...props}
            quickAddVisible={quickAddVisible}
            onOpenQuickAdd={() => setQuickAddVisible((prev) => !prev)}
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

      <QuickAddFloatingMenu
        visible={quickAddVisible}
        actions={quickActions}
        onClose={() => setQuickAddVisible(false)}
        onSelect={handleQuickAction}
      />
    </>
  );
}
