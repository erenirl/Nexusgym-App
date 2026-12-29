import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  interpolateColor,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Check, Trophy } from 'lucide-react-native';
import { SetType, WeightUnit, WorkoutSet } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { TYPOGRAPHY } from '@/theme/tokens';
import { SPRING_CHECK, TIMING_FAST } from '@/theme/motion';
import { displayWeightNum } from '@/utils/formatters';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';

interface AnimatedSetRowProps {
  workoutExerciseId: string;
  setItem: WorkoutSet;
  badgeLabel: string;
  badgeBg: string;
  badgeColor: string;
  previousText: string;
  unit: WeightUnit;
  isWFocused: boolean;
  isRFocused: boolean;
  isRpeFocused: boolean;
  draftText: string;
  onFocusField: (field: 'weight' | 'reps' | 'rpe', currentText: string) => void;
  onOpenSetType: (type: SetType) => void;
  onToggleComplete: () => void;
}

export function AnimatedSetRow({
  setItem: st,
  badgeLabel,
  badgeBg,
  badgeColor,
  previousText,
  unit,
  isWFocused,
  isRFocused,
  isRpeFocused,
  draftText,
  onFocusField,
  onOpenSetType,
  onToggleComplete,
}: AnimatedSetRowProps) {
  const { colors } = useTheme();
  const completeProgress = useSharedValue(st.completed ? 1 : 0);
  const checkScale = useSharedValue(1);
  const badgeScale = useSharedValue(1);

  useEffect(() => {
    completeProgress.value = withTiming(st.completed ? 1 : 0, TIMING_FAST);
    if (st.completed) {
      checkScale.value = withSequence(
        withTiming(0.78, { duration: 60 }),
        withSpring(1.08, SPRING_CHECK),
        withSpring(1, SPRING_CHECK)
      );
    }
  }, [st.completed, completeProgress, checkScale]);

  useEffect(() => {
    badgeScale.value = withSequence(
      withTiming(0.84, { duration: 55 }),
      withSpring(1, SPRING_CHECK)
    );
  }, [st.setType, badgeScale]);

  const rowStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      completeProgress.value,
      [0, 1],
      ['rgba(0,0,0,0)', colors.rowCompleteTint]
    ),
  }));

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const badgeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const dispW = displayWeightNum(st.weight, unit);
  const wText = isWFocused ? draftText : dispW > 0 ? String(dispW) : 'BW';
  const rText = isRFocused ? draftText : String(st.reps || '');
  const rpeText = isRpeFocused ? draftText : st.rpe ? String(st.rpe) : '–';

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      layout={LinearTransition.springify().damping(24).stiffness(280)}
      style={[styles.setRow, rowStyle]}
    >
      {/* SET Badge */}
      <View style={styles.colSet}>
        <Animated.View style={badgeAnimStyle}>
          <AnimatedPressable
            pressScale={0.9}
            haptic="selection"
            onPress={() => onOpenSetType(st.setType)}
            style={[styles.setBadge, { backgroundColor: badgeBg }]}
          >
            <Text style={[styles.setBadgeText, TYPOGRAPHY.tabularNums, { color: badgeColor }]}>
              {badgeLabel}
            </Text>
          </AnimatedPressable>
        </Animated.View>
      </View>

      {/* PREVIOUS */}
      <View style={styles.colPrev}>
        <Text
          style={[
            styles.prevText,
            TYPOGRAPHY.tabularNums,
            { color: st.completed ? colors.textPrimary : colors.textSecondary },
          ]}
          numberOfLines={1}
        >
          {previousText}
        </Text>
      </View>

      {/* KG/LBS Cell */}
      <Pressable
        onPress={() => onFocusField('weight', dispW > 0 ? String(dispW) : '')}
        style={[
          styles.inputCell,
          styles.colVal,
          {
            backgroundColor: st.completed ? 'transparent' : colors.tertiarySurface,
            borderColor: isWFocused ? colors.accent : 'transparent',
          },
        ]}
      >
        <Text style={[styles.cellText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
          {wText}
        </Text>
      </Pressable>

      {/* REPS Cell */}
      <Pressable
        onPress={() => onFocusField('reps', st.reps > 0 ? String(st.reps) : '')}
        style={[
          styles.inputCell,
          styles.colVal,
          {
            backgroundColor: st.completed ? 'transparent' : colors.tertiarySurface,
            borderColor: isRFocused ? colors.accent : 'transparent',
          },
        ]}
      >
        <Text style={[styles.cellText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
          {rText || st.targetRepRange || '0'}
        </Text>
      </Pressable>

      {/* RPE Cell */}
      <Pressable
        onPress={() => onFocusField('rpe', st.rpe ? String(st.rpe) : '')}
        style={[
          styles.inputCell,
          styles.colRpe,
          {
            backgroundColor: st.completed ? 'transparent' : colors.tertiarySurface,
            borderColor: isRpeFocused ? colors.accent : 'transparent',
          },
        ]}
      >
        <Text
          style={[
            styles.cellText,
            TYPOGRAPHY.tabularNums,
            { color: st.rpe || isRpeFocused ? colors.textPrimary : colors.textTertiary },
          ]}
        >
          {rpeText}
        </Text>
      </Pressable>

      {/* Checkmark */}
      <View style={styles.colCheck}>
        <Animated.View style={checkAnimStyle}>
          <AnimatedPressable
            pressScale={0.88}
            onPress={onToggleComplete}
            style={[
              styles.checkBox,
              { backgroundColor: st.completed ? colors.success : colors.tertiarySurface },
            ]}
          >
            <Check
              size={15}
              color={st.completed ? '#FFFFFF' : colors.textTertiary}
              strokeWidth={3}
            />
          </AnimatedPressable>
        </Animated.View>
        {st.isPR && st.completed && (
          <View style={[styles.prDot, { backgroundColor: colors.gold }]}>
            <Trophy size={8} color="#FFFFFF" />
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 10,
    gap: 4,
  },
  colSet: { width: 34, alignItems: 'center' },
  colPrev: { flex: 1.5, alignItems: 'center' },
  colVal: { flex: 0.95 },
  colRpe: { width: 40 },
  colCheck: { width: 34, alignItems: 'center', position: 'relative' },
  setBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setBadgeText: { fontSize: 12, fontWeight: '700' },
  prevText: { fontSize: 12, fontWeight: '500' },
  inputCell: {
    height: 32,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { fontSize: 14, fontWeight: '600' },
  checkBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prDot: {
    position: 'absolute',
    top: -4,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
