import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ArrowRight, Delete, KeyboardOff, Minus, Plus } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { TIMING_KEYBOARD } from '@/theme/motion';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';

interface CustomNumericKeypadProps {
  visible: boolean;
  onDigit: (d: string) => void;
  onBackspace: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onNext: () => void;
  onDismiss: () => void;
}

const KEYPAD_HEIGHT = 240;

export function CustomNumericKeypad({
  visible,
  onDigit,
  onBackspace,
  onIncrement,
  onDecrement,
  onNext,
  onDismiss,
}: CustomNumericKeypadProps) {
  const { colors } = useTheme();
  const [mounted, setMounted] = useState(visible);
  const translateY = useSharedValue(KEYPAD_HEIGHT);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = withTiming(0, TIMING_KEYBOARD);
    } else if (mounted) {
      translateY.value = withTiming(
        KEYPAD_HEIGHT,
        { duration: 190, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(setMounted)(false);
        }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!mounted) return null;

  const renderDigit = (label: string) => (
    <AnimatedPressable
      key={label}
      haptic="selection"
      pressScale={0.94}
      onPress={() => onDigit(label)}
      style={[styles.keyWrap, { backgroundColor: colors.keypadKey }]}
    >
      <Text style={[styles.keyText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
        {label}
      </Text>
    </AnimatedPressable>
  );

  return (
    <Animated.View
      style={[
        styles.wrap,
        { backgroundColor: colors.keypadBg, borderTopColor: colors.border },
        animStyle,
      ]}
    >
      <View style={styles.grid}>
        <View style={styles.digitsCol}>
          <View style={styles.row}>{['1', '2', '3'].map(renderDigit)}</View>
          <View style={styles.row}>{['4', '5', '6'].map(renderDigit)}</View>
          <View style={styles.row}>{['7', '8', '9'].map(renderDigit)}</View>
          <View style={styles.row}>
            {renderDigit('.')}
            {renderDigit('0')}
            <AnimatedPressable
              haptic="selection"
              pressScale={0.94}
              onPress={onBackspace}
              style={[styles.keyWrap, { backgroundColor: colors.keypadKey }]}
            >
              <Delete size={20} color={colors.textPrimary} />
            </AnimatedPressable>
          </View>
        </View>

        <View style={styles.sideCol}>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={onDismiss}
            style={[styles.sideKey, { backgroundColor: colors.secondarySurface }]}
          >
            <KeyboardOff size={18} color={colors.textPrimary} />
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={onIncrement}
            style={[styles.sideKey, { backgroundColor: colors.secondarySurface }]}
          >
            <Plus size={20} color={colors.textPrimary} />
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={onDecrement}
            style={[styles.sideKey, { backgroundColor: colors.secondarySurface }]}
          >
            <Minus size={20} color={colors.textPrimary} />
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={onNext}
            style={[styles.sideKey, { backgroundColor: colors.accent }]}
          >
            <ArrowRight size={20} color="#FFFFFF" />
          </AnimatedPressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    gap: 6,
  },
  digitsCol: {
    flex: 3,
    gap: 6,
  },
  sideCol: {
    flex: 1,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  keyWrap: {
    flex: 1,
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 20,
    fontWeight: '600',
  },
  sideKey: {
    flex: 1,
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
