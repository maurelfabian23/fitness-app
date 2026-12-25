import React, { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  type RefreshControlProps,
  ScrollView,
  View,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EASE_OUT_ORGANIC, MOTION_DURATIONS, SPRING_ORGANIC } from '@/src/lib/motion';

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  animateEntrance?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  className?: string;
  contentClassName?: string;
}

export function Screen({
  children,
  scrollable = true,
  keyboardAvoiding = false,
  animateEntrance = false,
  refreshControl,
  className = '',
  contentClassName = '',
}: ScreenProps) {
  const reducedMotion = useReducedMotion();
  const shouldAnimate = animateEntrance && !reducedMotion;
  const opacity = useSharedValue(shouldAnimate ? 0 : 1);
  const scaleProgress = useSharedValue(shouldAnimate ? 0 : 1);

  useEffect(() => {
    if (!shouldAnimate) {
      opacity.value = 1;
      scaleProgress.value = 1;
      return;
    }

    opacity.value = withTiming(1, {
      duration: MOTION_DURATIONS.normal,
      easing: EASE_OUT_ORGANIC,
    });
    scaleProgress.value = withSpring(1, SPRING_ORGANIC);
  }, [opacity, scaleProgress, shouldAnimate]);

  const entranceStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: interpolate(scaleProgress.value, [0, 1], [0.98, 1]) }],
  }));

  const content = scrollable ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName={`px-5 pb-28 pt-3 ${className} ${contentClassName}`}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View className={`flex-1 px-5 pb-6 pt-3 ${className} ${contentClassName}`}>
      {children}
    </View>
  );

  const body = animateEntrance ? (
    <Animated.View className="flex-1" style={entranceStyle}>
      {content}
    </Animated.View>
  ) : (
    content
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-obsidian">
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}
