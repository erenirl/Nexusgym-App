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

export function GlassCard({
  children,
  style,
  elevated = false,
  noPadding = false,
}: GlassCardProps) {
  const { colors, isDark } = useTheme();
  const innerStyle: ViewStyle = {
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
        style={[innerStyle, style]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        {
          borderRadius: RADII.card,
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.3 : elevated ? 0.1 : 0.04,
          shadowRadius: elevated ? 16 : 10,
          shadowOffset: { width: 0, height: elevated ? 6 : 3 },
          elevation: isDark ? 0 : elevated ? 4 : 1,
        },
        style,
      ]}
    >
      <View
        style={[
          innerStyle,
          {
            backgroundColor: elevated && isDark ? colors.tertiarySurface : colors.card,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}
