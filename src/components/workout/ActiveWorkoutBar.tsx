import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { ChevronUp, Trash2 } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseById } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { TYPOGRAPHY } from '@/theme/tokens';
import { formatDuration } from '@/utils/formatters';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { ConfirmModal } from '@/components/ui/ConfirmModal';

export function ActiveWorkoutBar() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const customExercises = useAppStore((s) => s.customExercises);
  const discardActiveWorkout = useAppStore((s) => s.discardActiveWorkout);

  const [elapsed, setElapsed] = useState(0);
  const [discardOpen, setDiscardOpen] = useState(false);
  const dotOpacity = useSharedValue(1);

  useEffect(() => {
    if (!activeWorkout) return;
    dotOpacity.value = withRepeat(withTiming(0.38, { duration: 900 }), -1, true);
    const tick = () => {
      const s = Math.max(
        0,
        Math.floor((Date.now() - new Date(activeWorkout.startedAt).getTime()) / 1000)
      );
      setElapsed(s);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      clearInterval(id);
      cancelAnimation(dotOpacity);
    };
  }, [activeWorkout, dotOpacity]);

  const pulseDotStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  if (!activeWorkout) return null;

  const firstUnfinished =
    activeWorkout.exercises.find((e) => e.sets.some((s) => !s.completed)) ??
    activeWorkout.exercises[0];
  const currentDef = firstUnfinished
    ? getExerciseById(firstUnfinished.exerciseId, customExercises)
    : undefined;

  return (
    <>
      <Animated.View
        entering={FadeInDown.duration(220)}
        style={[
          styles.bar,
          {
            backgroundColor: isDark ? 'rgba(28,28,30,0.96)' : 'rgba(255,255,255,0.96)',
            borderColor: colors.border,
          },
        ]}
      >
        <AnimatedPressable
          haptic="light"
          pressScale={0.92}
          onPress={() => router.push('/active-workout')}
          accessibilityLabel="Expand active workout"
          style={[styles.circleBtn, { backgroundColor: colors.tertiarySurface }]}
        >
          <ChevronUp size={19} color={colors.textPrimary} />
        </AnimatedPressable>

        <Pressable
          onPress={() => router.push('/active-workout')}
          style={styles.center}
        >
          <View style={styles.titleRow}>
            <Animated.View
              style={[styles.liveDot, { backgroundColor: colors.success }, pulseDotStyle]}
            />
            <Text style={[styles.timerTitle, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {t.active.workoutBarLabel} {formatDuration(elapsed, language)}
            </Text>
          </View>
          <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
            {currentDef?.name ?? activeWorkout.name}
          </Text>
        </Pressable>

        <AnimatedPressable
          haptic="selection"
          pressScale={0.92}
          onPress={() => setDiscardOpen(true)}
          accessibilityLabel="Discard active workout"
          style={[styles.circleBtn, { backgroundColor: colors.dangerSoft }]}
        >
          <Trash2 size={17} color={colors.danger} />
        </AnimatedPressable>
      </Animated.View>

      <ConfirmModal
        visible={discardOpen}
        title={t.active.discardTitle}
        message={t.active.discardMsg}
        confirmLabel={t.common.discard}
        cancelLabel={t.common.cancel}
        destructive
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          discardActiveWorkout();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginHorizontal: 14,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  timerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sub: {
    fontSize: 12,
  },
});
