import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Dumbbell, FilePlus2, MoreVertical, Plus, Timer } from 'lucide-react-native';
import { CompletedWorkout, SetType, WeightUnit, WorkoutExercise } from '@/types';
import { getExerciseById } from '@/data/exercises';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { TYPOGRAPHY } from '@/theme/tokens';
import { formatRestLabel } from '@/utils/formatters';
import { getPreviousSetLookup } from '@/utils/calculations';
import { ExerciseVisual } from '@/components/exercise/ExerciseVisual';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AnimatedSetRow } from './AnimatedSetRow';

export interface ActiveCellRef {
  workoutExerciseId: string;
  setId: string;
  field: 'weight' | 'reps' | 'rpe' | 'duration';
}

interface ExerciseSetCardProps {
  item: WorkoutExercise;
  sortedWorkouts: CompletedWorkout[];
  unit: WeightUnit;
  showRpe: boolean;
  showInlineTimer: boolean;
  runningTimerSetId: string | null;
  liveTimerSeconds: number;
  focusedCell: ActiveCellRef | null;
  selectAllPending: boolean;
  draftText: string;
  onFocusCell: (ref: ActiveCellRef, currentText: string) => void;
  onToggleInlineTimer: (workoutExerciseId: string, setId: string) => void;
  onToggleComplete: (workoutExerciseId: string, setId: string) => void;
  onOpenSetType: (workoutExerciseId: string, setId: string, current: SetType) => void;
  onOpenRestMenu: (workoutExerciseId: string, currentRest: number) => void;
  onOpenExerciseMenu: (workoutExerciseId: string) => void;
  onOpenExerciseDetail: (exerciseId: string) => void;
  onAddSet: (workoutExerciseId: string) => void;
  onChangeNote: (workoutExerciseId: string, text: string) => void;
  removingSetId: string | null;
  onRemoveSetComplete: (workoutExerciseId: string, setId: string) => void;
}

export const ExerciseSetCard = React.memo(function ExerciseSetCard({
  item,
  sortedWorkouts,
  unit,
  showRpe,
  showInlineTimer,
  runningTimerSetId,
  liveTimerSeconds,
  focusedCell,
  selectAllPending,
  draftText,
  onFocusCell,
  onToggleInlineTimer,
  onToggleComplete,
  onOpenSetType,
  onOpenRestMenu,
  onOpenExerciseMenu,
  onOpenExerciseDetail,
  onAddSet,
  onChangeNote,
  removingSetId,
  onRemoveSetComplete,
}: ExerciseSetCardProps) {
  const { colors } = useTheme();
  const { t, language } = useTranslation();
  const customExercises = useAppStore((s) => s.customExercises);
  const [noteOpen, setNoteOpen] = useState(item.notes.trim().length > 0);
  const seenSetIdsRef = useRef<Set<string>>(new Set(item.sets.map((s) => s.id)));

  useEffect(() => {
    for (const st of item.sets) {
      seenSetIdsRef.current.add(st.id);
    }
  }, [item.sets]);

  const def = getExerciseById(item.exerciseId, customExercises);

  const previousLabels = useMemo(() => {
    if (!def) return [];
    let wIdx = 0;
    let workIdx = 0;
    return item.sets.map((st) => {
      const idx = st.setType === 'W' ? wIdx++ : workIdx++;
      const prev = getPreviousSetLookup(
        item.exerciseId,
        st.setType,
        idx,
        sortedWorkouts,
        unit,
        def
      );
      return prev ? prev.formatted : st.targetRepRange ? `${t.active.goalPrefix} ${st.targetRepRange}` : '—';
    });
  }, [item.sets, item.exerciseId, sortedWorkouts, unit, def, t.active.goalPrefix]);

  if (!def) return null;

  const isDuration = def.trackingType === 'duration';
  const showWeightCol =
    def.trackingType === 'weight_reps' || def.trackingType === 'weighted_bodyweight';

  let workingNum = 0;
  const getSetBadgeColors = (type: SetType) => {
    if (type === 'W') return { bg: colors.warmupBg, text: colors.warmupText, label: 'W' };
    if (type === 'D') return { bg: colors.dropBg, text: colors.dropText, label: 'D' };
    if (type === 'F') return { bg: colors.failureBg, text: colors.failureText, label: 'F' };
    workingNum += 1;
    return {
      bg: colors.tertiarySurface,
      text: colors.textPrimary,
      label: String(workingNum),
    };
  };

  const showNoteInput = noteOpen || item.notes.trim().length > 0;

  return (
    <View style={styles.section}>
      {/* Borderless Edge-to-Edge Header (picture 4, 8) */}
      <View style={styles.headerRow}>
        <Pressable onPress={() => onOpenExerciseDetail(def.id)} style={styles.titleLeft}>
          <ExerciseVisual exercise={def} size="thumbnail" circular playing={false} />
          <Text style={[styles.exName, { color: colors.accent }]} numberOfLines={2}>
            {def.name}
          </Text>
        </Pressable>
        <AnimatedPressable
          haptic="selection"
          onPress={() => onOpenExerciseMenu(item.id)}
          style={styles.moreBtn}
          accessibilityLabel={t.active.exerciseOptions}
        >
          <MoreVertical size={19} color={colors.textSecondary} />
        </AnimatedPressable>
      </View>

      {/* Rest & Note Pills */}
      <View style={styles.pillsRow}>
        <AnimatedPressable
          haptic="selection"
          onPress={() => onOpenRestMenu(item.id, item.restSeconds)}
          style={[
            styles.actionPill,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Timer size={14} color={colors.textPrimary} />
          <Text
            style={[
              styles.actionPillText,
              TYPOGRAPHY.tabularNums,
              { color: item.restSeconds > 0 ? colors.textPrimary : colors.textSecondary },
            ]}
          >
            {t.restTimer.label}: {formatRestLabel(item.restSeconds, language)}
          </Text>
        </AnimatedPressable>

        <AnimatedPressable
          haptic="selection"
          onPress={() => setNoteOpen((v) => !v)}
          style={[
            styles.actionPill,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <FilePlus2 size={14} color={colors.textPrimary} />
          <Text style={[styles.actionPillText, { color: colors.textPrimary }]}>
            {t.common.note}
          </Text>
        </AnimatedPressable>
      </View>

      {showNoteInput && (
        <View style={styles.noteWrap}>
          <TextInput
            value={item.notes}
            onChangeText={(txt) => onChangeNote(item.id, txt)}
            onBlur={() => {
              if (!item.notes.trim()) setNoteOpen(false);
            }}
            placeholder={t.active.notePlaceholder}
            placeholderTextColor={colors.placeholderText}
            style={[
              styles.noteInput,
              { backgroundColor: colors.card, color: colors.textPrimary },
            ]}
          />
        </View>
      )}

      {/* Tracking-Type-Aware Column Headers */}
      <View style={styles.tableHeader}>
        <Text style={[styles.colHead, styles.colSet, { color: colors.textTertiary }]}>
          {t.active.setCol}
        </Text>
        <Text style={[styles.colHead, styles.colPrev, { color: colors.textTertiary }]}>
          {t.active.prevCol}
        </Text>
        {isDuration ? (
          <Text style={[styles.colHead, styles.colDuration, { color: colors.textTertiary }]}>
            {t.active.timeCol}
          </Text>
        ) : (
          <>
            {showWeightCol && (
              <View style={[styles.colVal, styles.weightHeadWrap]}>
                <Dumbbell size={11} color={colors.textTertiary} />
                <Text style={[styles.colHead, { color: colors.textTertiary }]}>
                  {def.trackingType === 'weighted_bodyweight'
                    ? `+${unit.toUpperCase()}`
                    : unit.toUpperCase()}
                </Text>
              </View>
            )}
            <Text style={[styles.colHead, styles.colVal, { color: colors.textTertiary }]}>
              {t.active.repsCol}
            </Text>
          </>
        )}
        {showRpe && !isDuration && (
          <Text style={[styles.colHead, styles.colRpe, { color: colors.textTertiary }]}>
            {t.active.rpeCol}
          </Text>
        )}
        <Text style={[styles.colHead, styles.colCheck, { color: colors.textTertiary }]}>✓</Text>
      </View>

      {/* Edge-to-Edge Set Rows */}
      <View style={styles.rowsWrap}>
        {item.sets.map((st, idx) => {
          const badge = getSetBadgeColors(st.setType);
          const animateEnter = !seenSetIdsRef.current.has(st.id);
          return (
            <AnimatedSetRow
              key={st.id}
              setItem={st}
              trackingType={def.trackingType}
              showRpe={showRpe}
              showInlineTimer={showInlineTimer}
              isTimerRunning={runningTimerSetId === st.id}
              liveTimerSeconds={liveTimerSeconds}
              badgeLabel={badge.label}
              badgeBg={badge.bg}
              badgeColor={badge.text}
              previousText={previousLabels[idx] ?? '—'}
              unit={unit}
              isWFocused={
                focusedCell?.workoutExerciseId === item.id &&
                focusedCell.setId === st.id &&
                focusedCell.field === 'weight'
              }
              isRFocused={
                focusedCell?.workoutExerciseId === item.id &&
                focusedCell.setId === st.id &&
                focusedCell.field === 'reps'
              }
              isRpeFocused={
                focusedCell?.workoutExerciseId === item.id &&
                focusedCell.setId === st.id &&
                focusedCell.field === 'rpe'
              }
              isDurFocused={
                focusedCell?.workoutExerciseId === item.id &&
                focusedCell.setId === st.id &&
                focusedCell.field === 'duration'
              }
              selectAllPending={selectAllPending}
              draftText={draftText}
              animateEnter={animateEnter}
              isRemoving={removingSetId === st.id}
              onRemoveComplete={() => onRemoveSetComplete(item.id, st.id)}
              onFocusField={(field, currentText) =>
                onFocusCell({ workoutExerciseId: item.id, setId: st.id, field }, currentText)
              }
              onToggleInlineTimer={() => onToggleInlineTimer(item.id, st.id)}
              onOpenSetType={(type) => onOpenSetType(item.id, st.id, type)}
              onToggleComplete={() => onToggleComplete(item.id, st.id)}
            />
          );
        })}
      </View>

      {/* + Add Set Pill */}
      <View style={styles.addSetWrap}>
        <AnimatedPressable
          haptic="light"
          onPress={() => onAddSet(item.id)}
          style={[styles.addSetBtn, { backgroundColor: colors.card }]}
        >
          <Plus size={16} color={colors.textPrimary} />
          <Text style={[styles.addSetText, { color: colors.textPrimary }]}>
            {t.active.addSet}
          </Text>
        </AnimatedPressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    paddingTop: 4,
    paddingBottom: 18,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    gap: 8,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  exName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  moreBtn: {
    padding: 6,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionPillText: {
    fontSize: 13,
    fontWeight: '600',
    includeFontPadding: false,
  },
  noteWrap: {
    paddingHorizontal: 14,
  },
  noteInput: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
    marginTop: 2,
  },
  colHead: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  weightHeadWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  rowsWrap: {},
  colSet: { width: 32, alignItems: 'center' },
  colPrev: { flex: 1.25, alignItems: 'center' },
  colVal: { flex: 0.95 },
  colDuration: { flex: 1.9, textAlign: 'center' },
  colRpe: { width: 42 },
  colCheck: { width: 34, alignItems: 'center' },
  addSetWrap: {
    paddingHorizontal: 14,
    marginTop: 2,
  },
  addSetBtn: {
    height: 42,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addSetText: {
    fontSize: 15,
    fontWeight: '600',
    includeFontPadding: false,
  },
});
