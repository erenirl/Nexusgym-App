import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FileText, MoreVertical, Plus, Timer } from 'lucide-react-native';
import { CompletedWorkout, SetType, WeightUnit, WorkoutExercise } from '@/types';
import { EXERCISE_MAP } from '@/data/exercises';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { formatRestLabel } from '@/utils/formatters';
import { getPreviousSetLookup } from '@/utils/calculations';
import { ExerciseVisual } from '@/components/exercise/ExerciseVisual';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AnimatedSetRow } from './AnimatedSetRow';

export interface ActiveCellRef {
  workoutExerciseId: string;
  setId: string;
  field: 'weight' | 'reps' | 'rpe';
}

interface ExerciseSetCardProps {
  item: WorkoutExercise;
  completedWorkouts: CompletedWorkout[];
  unit: WeightUnit;
  focusedCell: ActiveCellRef | null;
  draftText: string;
  onFocusCell: (ref: ActiveCellRef, currentText: string) => void;
  onToggleComplete: (workoutExerciseId: string, setId: string) => void;
  onOpenSetType: (workoutExerciseId: string, setId: string, current: SetType) => void;
  onOpenRestMenu: (workoutExerciseId: string, currentRest: number) => void;
  onOpenExerciseMenu: (workoutExerciseId: string) => void;
  onOpenExerciseDetail: (exerciseId: string) => void;
  onAddSet: (workoutExerciseId: string) => void;
  onChangeNote: (workoutExerciseId: string, text: string) => void;
}

export function ExerciseSetCard({
  item,
  completedWorkouts,
  unit,
  focusedCell,
  draftText,
  onFocusCell,
  onToggleComplete,
  onOpenSetType,
  onOpenRestMenu,
  onOpenExerciseMenu,
  onOpenExerciseDetail,
  onAddSet,
  onChangeNote,
}: ExerciseSetCardProps) {
  const { colors } = useTheme();
  const customExercises = useAppStore((s) => s.customExercises);
  const [showNote, setShowNote] = useState(Boolean(item.notes));
  const def =
    EXERCISE_MAP[item.exerciseId] ??
    customExercises.find((e) => e.id === item.exerciseId);
  if (!def) return null;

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

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => onOpenExerciseDetail(def.id)}
          style={styles.titleLeft}
        >
          <ExerciseVisual exercise={def} size="thumbnail" playing={false} />
          <View style={styles.titleTextWrap}>
            <Text style={[styles.exName, { color: colors.accent }]} numberOfLines={2}>
              {def.name}
            </Text>
          </View>
        </Pressable>
        <AnimatedPressable
          haptic="selection"
          pressScale={0.9}
          onPress={() => onOpenExerciseMenu(item.id)}
          style={styles.moreBtn}
          accessibilityLabel="Exercise options"
        >
          <MoreVertical size={18} color={colors.textSecondary} />
        </AnimatedPressable>
      </View>

      <View style={styles.pillsRow}>
        <AnimatedPressable
          haptic="selection"
          pressScale={0.95}
          onPress={() => onOpenRestMenu(item.id, item.restSeconds)}
          style={[styles.actionPill, { backgroundColor: colors.tertiarySurface }]}
        >
          <Timer size={13} color={colors.accent} />
          <Text style={[styles.actionPillText, TYPOGRAPHY.tabularNums, { color: colors.accent }]}>
            Rest: {item.restSeconds > 0 ? formatRestLabel(item.restSeconds) : 'Off'}
          </Text>
        </AnimatedPressable>

        <AnimatedPressable
          haptic="selection"
          pressScale={0.95}
          onPress={() => setShowNote((v) => !v)}
          style={[styles.actionPill, { backgroundColor: colors.tertiarySurface }]}
        >
          <FileText size={13} color={colors.textSecondary} />
          <Text style={[styles.actionPillText, { color: colors.textSecondary }]}>Note</Text>
        </AnimatedPressable>
      </View>

      {showNote && (
        <TextInput
          value={item.notes}
          onChangeText={(txt) => onChangeNote(item.id, txt)}
          placeholder="Add notes here (tempo, cues, grip...)"
          placeholderTextColor={colors.textTertiary}
          style={[
            styles.noteInput,
            { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
          ]}
        />
      )}

      <View style={styles.tableHeader}>
        <Text style={[styles.colHead, styles.colSet, { color: colors.textTertiary }]}>SET</Text>
        <Text style={[styles.colHead, styles.colPrev, { color: colors.textTertiary }]}>PREVIOUS</Text>
        <Text style={[styles.colHead, styles.colVal, { color: colors.textTertiary }]}>
          {unit.toUpperCase()}
        </Text>
        <Text style={[styles.colHead, styles.colVal, { color: colors.textTertiary }]}>REPS</Text>
        <Text style={[styles.colHead, styles.colRpe, { color: colors.textTertiary }]}>RPE</Text>
        <Text style={[styles.colHead, styles.colCheck, { color: colors.textTertiary }]}>✓</Text>
      </View>

      <View style={styles.rowsWrap}>
        {item.sets.map((st, idx) => {
          const badge = getSetBadgeColors(st.setType);
          const prev = getPreviousSetLookup(item.exerciseId, idx, completedWorkouts, unit);
          const prevText = prev
            ? prev.formatted
            : st.targetRepRange
            ? `Goal ${st.targetRepRange}`
            : '—';

          return (
            <AnimatedSetRow
              key={st.id}
              workoutExerciseId={item.id}
              setItem={st}
              badgeLabel={badge.label}
              badgeBg={badge.bg}
              badgeColor={badge.text}
              previousText={prevText}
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
              draftText={draftText}
              onFocusField={(field, currentText) =>
                onFocusCell({ workoutExerciseId: item.id, setId: st.id, field }, currentText)
              }
              onOpenSetType={(type) => onOpenSetType(item.id, st.id, type)}
              onToggleComplete={() => onToggleComplete(item.id, st.id)}
            />
          );
        })}
      </View>

      <AnimatedPressable
        haptic="light"
        pressScale={0.98}
        onPress={() => onAddSet(item.id)}
        style={[styles.addSetBtn, { backgroundColor: colors.tertiarySurface }]}
      >
        <Plus size={15} color={colors.textPrimary} />
        <Text style={[styles.addSetText, { color: colors.textPrimary }]}>Add Set</Text>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  titleTextWrap: { flex: 1 },
  exName: { fontSize: 16, fontWeight: '700' },
  moreBtn: { padding: 6 },
  pillsRow: { flexDirection: 'row', gap: 8 },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  actionPillText: { fontSize: 12, fontWeight: '600' },
  noteInput: {
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginTop: 2,
  },
  colHead: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  rowsWrap: { gap: 4 },
  colSet: { width: 34, alignItems: 'center' },
  colPrev: { flex: 1.5, alignItems: 'center' },
  colVal: { flex: 0.95 },
  colRpe: { width: 40 },
  colCheck: { width: 34, alignItems: 'center' },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADII.input,
    marginTop: 2,
  },
  addSetText: { fontSize: 14, fontWeight: '600' },
});
