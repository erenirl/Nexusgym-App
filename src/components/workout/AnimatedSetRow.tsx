import React, { useEffect, useRef } from 'react';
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
import { Check, Gauge, Pause, Play, Trophy } from 'lucide-react-native';
import { SetType, TrackingType, WeightUnit, WorkoutSet } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { TYPOGRAPHY } from '@/theme/tokens';
import { SPRING_CHECK, TIMING_FAST } from '@/theme/motion';
import { displayWeightNum, formatDurationInput } from '@/utils/formatters';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';

interface AnimatedSetRowProps {
  setItem: WorkoutSet;
  trackingType: TrackingType;
  showRpe: boolean;
  showInlineTimer: boolean;
  isTimerRunning: boolean;
  liveTimerSeconds: number;
  badgeLabel: string;
  badgeBg: string;
  badgeColor: string;
  previousText: string;
  unit: WeightUnit;
  isWFocused: boolean;
  isRFocused: boolean;
  isRpeFocused: boolean;
  isDurFocused: boolean;
  selectAllPending: boolean;
  draftText: string;
  onFocusField: (field: 'weight' | 'reps' | 'rpe' | 'duration', currentText: string) => void;
  onToggleInlineTimer: () => void;
  onOpenSetType: (type: SetType) => void;
  onToggleComplete: () => void;
}

export const AnimatedSetRow = React.memo(function AnimatedSetRow({
  setItem: st,
  trackingType,
  showRpe,
  showInlineTimer,
  isTimerRunning,
  liveTimerSeconds,
  badgeLabel,
  badgeBg,
  badgeColor,
  previousText,
  unit,
  isWFocused,
  isRFocused,
  isRpeFocused,
  isDurFocused,
  selectAllPending,
  draftText,
  onFocusField,
  onToggleInlineTimer,
  onOpenSetType,
  onToggleComplete,
}: AnimatedSetRowProps) {
  const { colors } = useTheme();
  const isFirstMount = useRef(true);
  const prevCompleted = useRef(st.completed);
  const prevType = useRef(st.setType);

  const completeProgress = useSharedValue(st.completed ? 1 : 0);
  const rowScale = useSharedValue(1);
  const checkScale = useSharedValue(1);
  const badgeScale = useSharedValue(1);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      prevCompleted.current = st.completed;
      prevType.current = st.setType;
      return;
    }

    if (st.completed !== prevCompleted.current) {
      completeProgress.value = withTiming(st.completed ? 1 : 0, TIMING_FAST);
      if (st.completed) {
        rowScale.value = withSequence(
          withTiming(1.028, { duration: 85 }),
          withSpring(1, { damping: 14, stiffness: 320 })
        );
        checkScale.value = withSequence(
          withTiming(0.78, { duration: 60 }),
          withSpring(1.1, SPRING_CHECK),
          withSpring(1, SPRING_CHECK)
        );
      }
      prevCompleted.current = st.completed;
    }
  }, [st.completed, st.setType, completeProgress, rowScale, checkScale]);

  useEffect(() => {
    if (prevType.current !== st.setType) {
      badgeScale.value = withSequence(
        withTiming(0.84, { duration: 55 }),
        withSpring(1, SPRING_CHECK)
      );
      prevType.current = st.setType;
    }
  }, [st.setType, badgeScale]);

  const rowStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      completeProgress.value,
      [0, 1],
      ['rgba(0,0,0,0)', colors.rowCompleteTint]
    ),
    transform: [{ scale: rowScale.value }],
  }));

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const badgeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const showWeightCol = trackingType === 'weight_reps' || trackingType === 'weighted_bodyweight';
  const isDuration = trackingType === 'duration';

  const rawWeightVal = st.weightLogged ? st.weight : st.placeholderWeight ?? 0;
  const dispWeight = displayWeightNum(rawWeightVal, unit);
  const weightIsMuted = !st.completed && !st.weightLogged && !isWFocused;
  const wText = isWFocused
    ? draftText
    : dispWeight > 0
    ? String(dispWeight)
    : trackingType === 'weighted_bodyweight'
    ? '0'
    : '—';

  const rawRepsVal = st.repsLogged ? st.reps : st.placeholderReps ?? 0;
  const repsIsMuted = !st.completed && !st.repsLogged && !isRFocused;
  const rText = isRFocused
    ? draftText
    : st.repsLogged && st.reps > 0
    ? String(st.reps)
    : rawRepsVal > 0
    ? String(rawRepsVal)
    : st.targetRepRange || '—';

  const effectiveDur = isTimerRunning
    ? liveTimerSeconds
    : st.durationLogged
    ? st.durationSeconds ?? 0
    : st.placeholderDurationSeconds ?? 0;
  const durIsMuted = !st.completed && !st.durationLogged && !isDurFocused && !isTimerRunning;
  const durText = isDurFocused
    ? draftText
    : effectiveDur > 0
    ? formatDurationInput(effectiveDur)
    : 'mm:ss';

  const cellBaseBorder = st.completed ? 'transparent' : colors.inputBorder;
  const textColor = (muted: boolean) => (muted ? colors.placeholderText : colors.textPrimary);

  return (
    <Animated.View
      entering={FadeInDown.duration(160)}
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
            { color: st.completed ? colors.textPrimary : colors.placeholderText },
          ]}
          numberOfLines={1}
        >
          {previousText}
        </Text>
      </View>

      {/* Duration column (Plank) */}
      {isDuration ? (
        <View style={styles.colDuration}>
          {showInlineTimer && (
            <AnimatedPressable
              haptic="selection"
              pressScale={0.88}
              onPress={onToggleInlineTimer}
              style={[
                styles.playCircle,
                {
                  borderColor: isTimerRunning ? colors.success : colors.accent,
                  backgroundColor: isTimerRunning ? 'rgba(48,209,88,0.16)' : 'transparent',
                },
              ]}
              accessibilityLabel={isTimerRunning ? 'Pause timer' : 'Start timer'}
            >
              {isTimerRunning ? (
                <Pause size={12} color={colors.success} fill={colors.success} />
              ) : (
                <Play size={12} color={colors.accent} fill={colors.accent} style={{ marginLeft: 1 }} />
              )}
            </AnimatedPressable>
          )}
          <Pressable
            onPress={() =>
              onFocusField(
                'duration',
                st.durationLogged && (st.durationSeconds ?? 0) > 0
                  ? formatDurationInput(st.durationSeconds!)
                  : ''
              )
            }
            style={[
              styles.inputCell,
              {
                flex: 1,
                borderColor: isDurFocused
                  ? colors.accent
                  : isTimerRunning
                  ? colors.success
                  : cellBaseBorder,
                backgroundColor:
                  isDurFocused && selectAllPending ? colors.accentSoft : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.cellText,
                TYPOGRAPHY.tabularNums,
                { color: isTimerRunning ? colors.accent : textColor(durIsMuted) },
              ]}
            >
              {durText}
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* KG / +KG Cell */}
          {showWeightCol && (
            <Pressable
              onPress={() =>
                onFocusField('weight', dispWeight > 0 ? String(dispWeight) : '')
              }
              style={[
                styles.inputCell,
                styles.colVal,
                {
                  borderColor: isWFocused ? colors.accent : cellBaseBorder,
                  backgroundColor:
                    isWFocused && selectAllPending ? colors.accentSoft : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.cellText,
                  TYPOGRAPHY.tabularNums,
                  { color: textColor(weightIsMuted) },
                ]}
              >
                {wText}
              </Text>
            </Pressable>
          )}

          {/* REPS Cell */}
          <Pressable
            onPress={() =>
              onFocusField('reps', rawRepsVal > 0 ? String(rawRepsVal) : '')
            }
            style={[
              styles.inputCell,
              styles.colVal,
              {
                borderColor: isRFocused ? colors.accent : cellBaseBorder,
                backgroundColor:
                  isRFocused && selectAllPending ? colors.accentSoft : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.cellText,
                TYPOGRAPHY.tabularNums,
                { color: textColor(repsIsMuted) },
              ]}
            >
              {rText}
            </Text>
          </Pressable>
        </>
      )}

      {/* RPE Cell (hidden by default; Gauge icon when enabled & unlogged, matching picture 8) */}
      {showRpe && !isDuration && (
        <Pressable
          onPress={() => onFocusField('rpe', st.rpe ? String(st.rpe) : '')}
          style={[
            styles.inputCell,
            styles.colRpe,
            {
              borderColor: isRpeFocused ? colors.accent : cellBaseBorder,
              backgroundColor:
                isRpeFocused && selectAllPending ? colors.accentSoft : 'transparent',
            },
          ]}
        >
          {isRpeFocused ? (
            <Text style={[styles.cellText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {draftText || '–'}
            </Text>
          ) : st.rpe ? (
            <Text style={[styles.cellText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {st.rpe}
            </Text>
          ) : (
            <Gauge size={16} color={st.completed ? colors.textPrimary : colors.textTertiary} />
          )}
        </Pressable>
      )}

      {/* Checkmark */}
      <View style={styles.colCheck}>
        <Animated.View style={checkAnimStyle}>
          <AnimatedPressable
            pressScale={0.88}
            onPress={onToggleComplete}
            style={[
              styles.checkBox,
              {
                backgroundColor: st.completed ? colors.success : colors.tertiarySurface,
              },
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
});

const styles = StyleSheet.create({
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    gap: 8,
    minHeight: 46,
  },
  colSet: { width: 32, alignItems: 'center' },
  colPrev: { flex: 1.25, alignItems: 'center' },
  colVal: { flex: 0.95 },
  colDuration: { flex: 1.9, flexDirection: 'row', alignItems: 'center', gap: 8 },
  colRpe: { width: 42 },
  colCheck: { width: 34, alignItems: 'center', position: 'relative' },
  setBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setBadgeText: { fontSize: 13, fontWeight: '700', includeFontPadding: false },
  prevText: { fontSize: 13, fontWeight: '500' },
  inputCell: {
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  cellText: { fontSize: 15, fontWeight: '600', includeFontPadding: false },
  playCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBox: {
    width: 30,
    height: 30,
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
