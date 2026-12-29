import { Easing } from 'react-native-reanimated';

export const SPRING_SHEET = {
  damping: 28,
  stiffness: 320,
  mass: 0.9,
} as const;

export const SPRING_SNAPPY = {
  damping: 24,
  stiffness: 380,
  mass: 0.8,
} as const;

export const SPRING_CHECK = {
  damping: 16,
  stiffness: 340,
  mass: 0.7,
} as const;

export const TIMING_FAST = {
  duration: 160,
  easing: Easing.out(Easing.cubic),
} as const;

export const TIMING_MICRO = {
  duration: 70,
  easing: Easing.out(Easing.quad),
} as const;

export const TIMING_KEYBOARD = {
  duration: 220,
  easing: Easing.out(Easing.cubic),
} as const;
