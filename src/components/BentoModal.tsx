import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  EASE_OUT_ORGANIC,
  MOTION_DURATIONS,
  SPRING_ORGANIC,
} from '@/src/lib/motion';
import { useAppTheme } from '@/src/theme/ThemeProvider';

interface BentoModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  position?: 'bottom' | 'center';
  showHandle?: boolean;
  contentClassName?: string;
  contentStyle?: StyleProp<ViewStyle>;
}

export function BentoModal({
  visible,
  onClose,
  children,
  position = 'bottom',
  showHandle = true,
  contentClassName = '',
  contentStyle,
}: BentoModalProps) {
  const { themeVars } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [rendered, setRendered] = useState(visible);

  if (visible && !rendered) {
    setRendered(true);
  }

  const backdropOpacity = useSharedValue(0);
  const sheetProgress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        backdropOpacity.set(1);
        sheetProgress.set(1);
        return;
      }
      backdropOpacity.set(0);
      sheetProgress.set(0);
      backdropOpacity.set(
        withTiming(1, {
          duration: MOTION_DURATIONS.fast + 20,
          easing: EASE_OUT_ORGANIC,
        })
      );
      sheetProgress.set(withSpring(1, SPRING_ORGANIC));
      return;
    }

    if (!rendered) return;

    if (reducedMotion) {
      backdropOpacity.set(0);
      sheetProgress.set(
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
    sheetProgress.set(
      withTiming(
        0,
        {
          duration: MOTION_DURATIONS.fast,
          easing: EASE_OUT_ORGANIC,
        },
        (finished) => {
          if (finished) {
            runOnJS(setRendered)(false);
          }
        }
      )
    );
  }, [backdropOpacity, reducedMotion, rendered, sheetProgress, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => {
    const startY = position === 'bottom' ? 24 : 12;
    return {
      opacity: interpolate(sheetProgress.value, [0, 0.4, 1], [0, 0.9, 1]),
      transform: [
        { translateY: interpolate(sheetProgress.value, [0, 1], [startY, 0]) },
        { scale: interpolate(sheetProgress.value, [0, 1], [0.95, 1]) },
      ],
    };
  });

  if (!rendered) return null;

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={themeVars}
          className={`flex-1 ${
            position === 'bottom' ? 'justify-end' : 'justify-center px-5'
          }`}
        >
          <Animated.View
            style={backdropStyle}
            className="absolute inset-0 bg-black/75"
          >
            <Pressable className="flex-1" onPress={onClose} />
          </Animated.View>

          {position === 'bottom' ? (
            <Animated.View
              style={[
                { paddingBottom: Math.max(insets.bottom, 20) },
                sheetStyle,
                contentStyle,
              ]}
              className={`rounded-t-[32px] border-t border-border-subtle bg-surface px-5 pt-5 ${contentClassName}`}
            >
              {showHandle ? (
                <View className="mb-4 h-1 w-10 self-center rounded-full bg-border-subtle" />
              ) : null}
              {children}
            </Animated.View>
          ) : (
            <Animated.View
              style={[sheetStyle, contentStyle]}
              className={`rounded-3xl border border-border-subtle bg-surface p-5 ${contentClassName}`}
            >
              {children}
            </Animated.View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
