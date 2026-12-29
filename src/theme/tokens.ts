import { MuscleGroup } from '@/types';

export interface ThemeColors {
  canvas: string;
  card: string;
  secondarySurface: string;
  tertiarySurface: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  placeholderText: string;
  inputBorder: string;
  accent: string;
  accentSoft: string;
  accentContrast: string;
  success: string;
  rowCompleteTint: string;
  musclePrimary: string;
  muscleSecondary: string;
  warmupBg: string;
  warmupText: string;
  dropBg: string;
  dropText: string;
  failureBg: string;
  failureText: string;
  recoveryFatigued: string;
  recoveryModerate: string;
  recoveryRecovering: string;
  recoveryFresh: string;
  gold: string;
  goldSoft: string;
  glassTint: string;
  tabBarBg: string;
  skeletonBody: string;
  skeletonStroke: string;
  passGradientStart: string;
  passGradientMid: string;
  passGradientEnd: string;
  passText: string;
  passSubtext: string;
  overlayBg: string;
  keypadBg: string;
  keypadKey: string;
  danger: string;
  dangerSoft: string;
}

export const LIGHT_COLORS: ThemeColors = {
  canvas: '#F2F2F7',
  card: '#FFFFFF',
  secondarySurface: '#E5E5EA',
  tertiarySurface: '#F5F5F7',
  border: 'rgba(60,60,67,0.12)',
  textPrimary: '#000000',
  textSecondary: '#6C6C70',
  textTertiary: '#8E8E93',
  placeholderText: 'rgba(0,0,0,0.34)',
  inputBorder: 'rgba(60,60,67,0.18)',
  accent: '#007AFF',
  accentSoft: 'rgba(0,122,255,0.12)',
  accentContrast: '#FFFFFF',
  success: '#34C759',
  rowCompleteTint: 'rgba(52,199,89,0.16)',
  musclePrimary: '#FF3B30',
  muscleSecondary: '#FF9500',
  warmupBg: 'rgba(255,204,0,0.22)',
  warmupText: '#B27B00',
  dropBg: 'rgba(88,86,214,0.16)',
  dropText: '#4947C2',
  failureBg: 'rgba(255,59,48,0.16)',
  failureText: '#D7261E',
  recoveryFatigued: '#FF3B30',
  recoveryModerate: '#FF9500',
  recoveryRecovering: '#FFCC00',
  recoveryFresh: '#34C759',
  gold: '#F5A623',
  goldSoft: 'rgba(245,166,35,0.16)',
  glassTint: 'rgba(255,255,255,0.78)',
  tabBarBg: 'rgba(255,255,255,0.88)',
  skeletonBody: '#E5E5EA',
  skeletonStroke: '#C7C7CC',
  passGradientStart: '#121826',
  passGradientMid: '#1C2438',
  passGradientEnd: '#0B0F1A',
  passText: '#FFFFFF',
  passSubtext: 'rgba(255,255,255,0.68)',
  overlayBg: 'rgba(0,0,0,0.42)',
  keypadBg: '#E9ECF2',
  keypadKey: '#FFFFFF',
  danger: '#FF3B30',
  dangerSoft: 'rgba(255,59,48,0.12)',
};

export const DARK_COLORS: ThemeColors = {
  canvas: '#000000',
  card: '#1C1C1E',
  secondarySurface: '#2C2C2E',
  tertiarySurface: '#242426',
  border: 'rgba(255,255,255,0.12)',
  textPrimary: '#FFFFFF',
  textSecondary: '#A1A1AA',
  textTertiary: '#8E8E93',
  placeholderText: 'rgba(255,255,255,0.38)',
  inputBorder: 'rgba(255,255,255,0.18)',
  accent: '#0A84FF',
  accentSoft: 'rgba(10,132,255,0.20)',
  accentContrast: '#FFFFFF',
  success: '#30D158',
  rowCompleteTint: 'rgba(48,209,88,0.18)',
  musclePrimary: '#FF453A',
  muscleSecondary: '#FF9F0A',
  warmupBg: 'rgba(255,214,10,0.22)',
  warmupText: '#FFD60A',
  dropBg: 'rgba(94,92,230,0.24)',
  dropText: '#A8A7FF',
  failureBg: 'rgba(255,69,58,0.22)',
  failureText: '#FF6961',
  recoveryFatigued: '#FF453A',
  recoveryModerate: '#FF9F0A',
  recoveryRecovering: '#FFD60A',
  recoveryFresh: '#30D158',
  gold: '#FFD60A',
  goldSoft: 'rgba(255,214,10,0.18)',
  glassTint: 'rgba(28,28,30,0.82)',
  tabBarBg: 'rgba(22,22,24,0.90)',
  skeletonBody: '#2C2C2E',
  skeletonStroke: '#48484A',
  passGradientStart: '#1D2230',
  passGradientMid: '#121622',
  passGradientEnd: '#090B11',
  passText: '#FFFFFF',
  passSubtext: 'rgba(255,255,255,0.68)',
  overlayBg: 'rgba(0,0,0,0.68)',
  keypadBg: '#161618',
  keypadKey: '#2C2C2E',
  danger: '#FF453A',
  dangerSoft: 'rgba(255,69,58,0.18)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADII = {
  sm: 8,
  input: 12,
  pill: 12,
  card: 18,
  hero: 22,
  full: 999,
} as const;

export const TYPOGRAPHY = {
  tabularNums: { fontVariant: ['tabular-nums'] as ('tabular-nums')[] },
} as const;

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  lats: 'Lats',
  traps: 'Traps',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  abs: 'Abs',
  quads: 'Quads',
  glutes: 'Glutes',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

export const ALL_MUSCLES: MuscleGroup[] = [
  'chest',
  'lats',
  'traps',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'quads',
  'glutes',
  'hamstrings',
  'calves',
];
