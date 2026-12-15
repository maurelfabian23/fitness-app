import { Easing } from 'react-native-reanimated';

export const SPRING_ORGANIC = {
  damping: 22,
  stiffness: 260,
  mass: 0.9,
} as const;

export const SPRING_SNAPPY = {
  damping: 20,
  stiffness: 340,
  mass: 0.8,
} as const;

export const SPRING_GENTLE = {
  damping: 26,
  stiffness: 200,
  mass: 1,
} as const;

export const EASE_OUT_ORGANIC = Easing.bezier(0.22, 1, 0.36, 1);

export const MOTION_DURATIONS = {
  fast: 160,
  normal: 240,
  slow: 320,
} as const;
