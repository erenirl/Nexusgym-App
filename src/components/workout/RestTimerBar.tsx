import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Timer } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { SPRING_SHEET } from '@/theme/motion';
import { formatTimerClock } from '@/utils/formatters';
import { hapticSuccess } from '@/utils/haptics';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';

export function RestTimerBar() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const restTimer = useAppStore((s) => s.restTimer);
  const adjustRestTimer = useAppStore((s) => s.adjustRestTimer);
  const stopRestTimer = useAppStore((s) => s.stopRestTimer);
  const [remaining, setRemaining] = useState(0);
  const [mounted, setMounted] = useState(restTimer.active);

  const translateY = useSharedValue(84);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (restTimer.active) {
      setMounted(true);
      translateY.value = withSpring(0, SPRING_SHEET);
      opacity.value = withTiming(1, { duration: 180 });
    } else if (mounted) {
      opacity.value = withTiming(0, { duration: 160 });
      translateY.value = withTiming(84, { duration: 200 }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restTimer.active]);

  useEffect(() => {
    if (!restTimer.active || !restTimer.endTimeMs) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((restTimer.endTimeMs! - Date.now()) / 1000));
      setRemaining(rem);
      if (rem === 0) {
        hapticSuccess();
        stopRestTimer();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [restTimer.active, restTimer.endTimeMs, stopRestTimer]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!mounted) return null;

  const pct =
    restTimer.totalSeconds > 0
      ? Math.min(100, (remaining / restTimer.totalSeconds) * 100)
      : 0;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
          borderColor: colors.border,
        },
        animStyle,
      ]}
    >
      <View style={[styles.progressBg, { backgroundColor: colors.tertiarySurface }]}>
        <View
          style={[
            styles.progressFill,
            { width: `${pct}%`, backgroundColor: colors.accent },
          ]}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.left}>
          <Timer size={16} color={colors.accent} />
          <View>
            <Text style={[styles.clock, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {formatTimerClock(remaining)}
            </Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
              {t.restTimer.label} · {restTimer.exerciseName}
            </Text>
          </View>
        </View>

        <View style={styles.btns}>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={() => adjustRestTimer(-15)}
            style={[styles.pill, { backgroundColor: colors.tertiarySurface }]}
          >
            <Text style={[styles.pillText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              -15s
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={() => adjustRestTimer(15)}
            style={[styles.pill, { backgroundColor: colors.tertiarySurface }]}
          >
            <Text style={[styles.pillText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              +15s
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.94}
            onPress={stopRestTimer}
            style={[styles.pill, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.pillText, { color: '#FFFFFF' }]}>{t.common.skip}</Text>
          </AnimatedPressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 14,
    marginBottom: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  progressBg: { height: 4, width: '100%' },
  progressFill: { height: '100%' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  clock: { fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 11 },
  btns: { flexDirection: 'row', gap: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.full },
  pillText: { fontSize: 12, fontWeight: '700' },
});
