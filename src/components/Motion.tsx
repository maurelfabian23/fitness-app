import { useFocusEffect } from 'expo-router';
import React, { useCallback, useRef } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { hapticLight, hapticMedium, hapticSelection } from '@/src/lib/haptics';
import {
  EASE_OUT_ORGANIC,
  MOTION_DURATIONS,
  SPRING_ORGANIC,
  SPRING_SNAPPY,
} from '@/src/lib/motion';

export type HapticFeedbackType = 'light' | 'medium' | 'selection' | 'none';

function triggerHaptic(type: HapticFeedbackType) {
  if (type === 'none') return;
  if (type === 'medium') {
    hapticMedium();
    return;
  }
  if (type === 'selection') {
    hapticSelection();
    return;
  }
  hapticLight();
}

interface ScalePressableProps extends PressableProps {
  children: React.ReactNode;
  scaleTo?: number;
  haptic?: HapticFeedbackType;
  containerClassName?: string;
  containerStyle?: StyleProp<ViewStyle>;
  className?: string;
}

export function ScalePressable({
  children,
  scaleTo = 0.965,
  haptic = 'light',
  containerClassName,
  containerStyle,
  className,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: ScalePressableProps) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = (event: GestureResponderEvent) => {
    if (!disabled) {
      triggerHaptic(haptic);
      if (!reducedMotion) {
        scale.set(withSpring(scaleTo, SPRING_SNAPPY));
      }
    }
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    if (!reducedMotion) {
      scale.set(withSpring(1, SPRING_SNAPPY));
    }
    onPressOut?.(event);
  };

  return (
    <Animated.View
      className={containerClassName}
      style={[animatedStyle, containerStyle]}
    >
      <Pressable
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className={className}
        {...rest}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

interface BentoRevealProps {
  children: React.ReactNode;
  index?: number;
  replayOnFocus?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export function BentoReveal({
  children,
  index = 0,
  replayOnFocus = false,
  className,
  style,
}: BentoRevealProps) {
  const reducedMotion = useReducedMotion();
  const hasAnimatedRef = useRef(false);
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const transformProgress = useSharedValue(reducedMotion ? 1 : 0);

  useFocusEffect(
    useCallback(() => {
      if (reducedMotion) {
        opacity.set(1);
        transformProgress.set(1);
        return;
      }

      if (!replayOnFocus && hasAnimatedRef.current) {
        opacity.set(1);
        transformProgress.set(1);
        return;
      }

      hasAnimatedRef.current = true;
      opacity.set(0);
      transformProgress.set(0);

      const delay = Math.min(index * 38, 220);

      opacity.set(
        withDelay(
          delay,
          withTiming(1, {
            duration: MOTION_DURATIONS.normal,
            easing: EASE_OUT_ORGANIC,
          })
        )
      );
      transformProgress.set(
        withDelay(delay, withSpring(1, SPRING_ORGANIC))
      );
    }, [index, opacity, reducedMotion, replayOnFocus, transformProgress])
  );

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: interpolate(transformProgress.value, [0, 1], [12, 0]) },
      { scale: interpolate(transformProgress.value, [0, 1], [0.965, 1]) },
    ],
  }));

  return (
    <Animated.View className={className} style={[animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}
