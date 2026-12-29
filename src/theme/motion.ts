import { Easing } from 'react-native-reanimated';

export const SPRING_SHEET = {
  damping: 38,
  stiffness: 360,
  mass: 0.9,
} as const;

export const SPRING_SNAPPY = {
  damping: 40,
  stiffness: 420,
  mass: 0.8,
} as const;

export const SPRING_CHECK = {
  damping: 32,
  stiffness: 380,
  mass: 0.7,
} as const;

export const TIMING_FAST = {
  duration: 140,
  easing: Easing.out(Easing.cubic),
} as const;

export const TIMING_MICRO = {
  duration: 55,
  easing: Easing.out(Easing.quad),
} as const;

export const TIMING_KEYBOARD = {
  duration: 200,
  easing: Easing.out(Easing.cubic),
} as const;
