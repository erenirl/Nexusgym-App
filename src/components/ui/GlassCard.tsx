import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useTheme } from '@/theme/ThemeContext';
import { RADII } from '@/theme/tokens';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  noPadding?: boolean;
}

function canUseLiquidGlass(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return typeof isLiquidGlassAvailable === 'function' && isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

export function GlassCard({ children, style, elevated = false, noPadding = false }: GlassCardProps) {
  const { colors, isDark } = useTheme();
  const baseStyle: ViewStyle = {
    borderRadius: RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: noPadding ? 0 : 16,
    overflow: 'hidden',
  };

  if (canUseLiquidGlass()) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={isDark ? 'dark' : 'light'}
        style={[baseStyle, style]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        baseStyle,
        {
          backgroundColor: elevated ? colors.card : colors.card,
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.25 : 0.04,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: isDark ? 0 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
