import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronDown, Info, Plus, Timer, Trash2 } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { EXERCISE_MAP } from '@/data/exercises';
import { SetType } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import {
  calcCompletedSetsCount,
  calcWorkoutVolume,
  getTrainedMusclesForExercises,
} from '@/utils/calculations';
import { formatTimerClock, formatVolume, toKg } from '@/utils/formatters';
import { MuscleBodyMap } from '@/components/body/MuscleBodyMap';
import { ActiveCellRef, ExerciseSetCard } from '@/components/workout/ExerciseSetCard';
import { CustomNumericKeypad } from '@/components/workout/CustomNumericKeypad';
import { RestTimerBar } from '@/components/workout/RestTimerBar';
import { SetTypeSheet } from '@/components/workout/SetTypeSheet';
import { RestTimerWheelSheet } from '@/components/workout/RestTimerWheelSheet';
import { ExercisePickerModal } from '@/components/exercise/ExercisePickerModal';
import { ActionSheetModal } from '@/components/ui/ActionSheetModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { InfoDialogModal } from '@/components/ui/InfoDialogModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

const STAT_HELP = {
  duration: {
    title: 'Duration',
    message:
      'Total elapsed time since you started this workout session. It continues ticking even if you minimize Log Workout to check your Gym Pass or Exercise Library.',
  },
  volume: {
    title: 'Volume',
    message:
      'Cumulative load lifted (weight × reps) across all completed sets in your current workout. Bodyweight sets without added load are excluded.',
  },
  sets: {
    title: 'Sets',
    message:
      'Total number of completed sets in your current workout. Warm-up sets are included.',
  },
} as const;

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const customExercises = useAppStore((s) => s.customExercises);
  const unit = useAppStore((s) => s.settings.weightUnit);

  const updateActiveWorkoutName = useAppStore((s) => s.updateActiveWorkoutName);
  const addExerciseToActive = useAppStore((s) => s.addExerciseToActive);
  const replaceExerciseInActive = useAppStore((s) => s.replaceExerciseInActive);
  const removeExerciseFromActive = useAppStore((s) => s.removeExerciseFromActive);
  const addSetToActive = useAppStore((s) => s.addSetToActive);
  const updateSetInActive = useAppStore((s) => s.updateSetInActive);
  const toggleSetComplete = useAppStore((s) => s.toggleSetComplete);
  const deleteSetFromActive = useAppStore((s) => s.deleteSetFromActive);
  const setExerciseRestInActive = useAppStore((s) => s.setExerciseRestInActive);
  const setExerciseNoteInActive = useAppStore((s) => s.setExerciseNoteInActive);
  const startRestTimer = useAppStore((s) => s.startRestTimer);
  const finishActiveWorkout = useAppStore((s) => s.finishActiveWorkout);
  const discardActiveWorkout = useAppStore((s) => s.discardActiveWorkout);

  const [elapsed, setElapsed] = useState(0);
  const [focusedCell, setFocusedCell] = useState<ActiveCellRef | null>(null);
  const [draftText, setDraftText] = useState('');
  const [pickerMode, setPickerMode] = useState<{ open: boolean; replaceExId?: string }>({
    open: false,
  });
  const [setTypeSheet, setSetTypeSheet] = useState<{
    weId: string;
    setId: string;
    current: SetType;
  } | null>(null);
  const [restSheet, setRestSheet] = useState<{
    weId: string;
    current: number;
    exerciseName: string;
  } | null>(null);
  const [exMenuId, setExMenuId] = useState<string | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [statHelp, setStatHelp] = useState<keyof typeof STAT_HELP | null>(null);

  useEffect(() => {
    if (!activeWorkout) return;
    const tick = () => {
      setElapsed(
        Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.startedAt).getTime()) / 1000))
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeWorkout]);

  const trainedMuscles = useMemo(
    () =>
      activeWorkout
        ? getTrainedMusclesForExercises(activeWorkout.exercises, EXERCISE_MAP, true)
        : { primary: [], secondary: [] },
    [activeWorkout]
  );

  if (!activeWorkout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Active Workout</Text>
          <AnimatedPressable
            haptic="light"
            onPress={() => router.back()}
            style={[styles.finishBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.finishText}>Go Back</Text>
          </AnimatedPressable>
        </View>
      </SafeAreaView>
    );
  }

  const volumeKg = calcWorkoutVolume(activeWorkout.exercises);
  const setsDone = calcCompletedSetsCount(activeWorkout.exercises);

  const commitDraftValue = (ref: ActiveCellRef, raw: string) => {
    const parsed = parseFloat(raw);
    const val = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    if (ref.field === 'weight') {
      updateSetInActive(ref.workoutExerciseId, ref.setId, { weight: toKg(val, unit) });
    } else if (ref.field === 'reps') {
      updateSetInActive(ref.workoutExerciseId, ref.setId, { reps: Math.round(val) });
    } else {
      updateSetInActive(ref.workoutExerciseId, ref.setId, {
        rpe: val > 0 ? Math.min(10, Math.round(val * 2) / 2) : undefined,
      });
    }
  };

  const handleDigit = (d: string) => {
    if (!focusedCell) return;
    if (d === '.' && draftText.includes('.')) return;
    if (draftText.length >= 6) return;
    const next = draftText === '0' && d !== '.' ? d : draftText + d;
    setDraftText(next);
    commitDraftValue(focusedCell, next);
  };

  const handleBackspace = () => {
    if (!focusedCell) return;
    const next = draftText.slice(0, -1);
    setDraftText(next);
    commitDraftValue(focusedCell, next);
  };

  const handleStep = (dir: 1 | -1) => {
    if (!focusedCell) return;
    const current = parseFloat(draftText) || 0;
    const step = focusedCell.field === 'weight' ? 2.5 : focusedCell.field === 'rpe' ? 0.5 : 1;
    const nextVal = Math.max(0, Math.round((current + dir * step) * 10) / 10);
    const nextStr = String(nextVal);
    setDraftText(nextStr);
    commitDraftValue(focusedCell, nextStr);
  };

  const handleNextCell = () => {
    if (!focusedCell) return;
    const order: ('weight' | 'reps' | 'rpe')[] = ['weight', 'reps', 'rpe'];
    const ex = activeWorkout.exercises.find((e) => e.id === focusedCell.workoutExerciseId);
    if (!ex) {
      setFocusedCell(null);
      return;
    }
    const fIdx = order.indexOf(focusedCell.field);
    if (fIdx < order.length - 1) {
      const nf = order[fIdx + 1];
      const st = ex.sets.find((s) => s.id === focusedCell.setId);
      setFocusedCell({ ...focusedCell, field: nf });
      setDraftText(
        nf === 'reps' ? String(st?.reps ?? '') : nf === 'rpe' ? (st?.rpe ? String(st.rpe) : '') : ''
      );
      return;
    }
    const sIdx = ex.sets.findIndex((s) => s.id === focusedCell.setId);
    if (sIdx < ex.sets.length - 1) {
      const ns = ex.sets[sIdx + 1];
      setFocusedCell({ workoutExerciseId: ex.id, setId: ns.id, field: 'weight' });
      setDraftText(ns.weight > 0 ? String(ns.weight) : '');
    } else {
      setFocusedCell(null);
    }
  };

  const handleToggleComplete = (weId: string, setId: string) => {
    const res = toggleSetComplete(weId, setId);
    if (res.completed) {
      if (res.isPR) hapticSuccess();
      else hapticLight();
    }
  };

  const handleFinish = () => {
    setFocusedCell(null);
    const id = finishActiveWorkout();
    if (id) {
      hapticSuccess();
      router.replace({ pathname: '/workout-complete', params: { id } });
    }
  };

  const openRestForExercise = (weId: string, current: number) => {
    const ex = activeWorkout.exercises.find((e) => e.id === weId);
    const def = ex
      ? EXERCISE_MAP[ex.exerciseId] ?? customExercises.find((c) => c.id === ex.exerciseId)
      : undefined;
    setRestSheet({ weId, current, exerciseName: def?.name ?? 'Exercise' });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <AnimatedPressable
          haptic="light"
          pressScale={0.9}
          onPress={() => router.back()}
          style={[styles.iconCircle, { backgroundColor: colors.tertiarySurface }]}
          accessibilityLabel="Minimize workout"
        >
          <ChevronDown size={20} color={colors.textPrimary} />
        </AnimatedPressable>

        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Log Workout</Text>

        <View style={styles.topRight}>
          <AnimatedPressable
            haptic="selection"
            pressScale={0.9}
            onPress={() => startRestTimer(90, 'Manual Rest')}
            style={[styles.iconCircle, { backgroundColor: colors.tertiarySurface }]}
            accessibilityLabel="Start rest timer"
          >
            <Timer size={18} color={colors.textPrimary} />
          </AnimatedPressable>
          <AnimatedPressable
            haptic="light"
            onPress={handleFinish}
            style={[styles.finishBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.finishText}>Finish</Text>
          </AnimatedPressable>
        </View>
      </View>

      {/* Live Stats Strip (tappable for InfoDialogModal explanations) */}
      <View style={[styles.statsBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <AnimatedPressable
          haptic="selection"
          pressScale={0.94}
          onPress={() => setStatHelp('duration')}
          style={styles.statCol}
        >
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Duration</Text>
          <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.accent }]}>
            {formatTimerClock(elapsed)}
          </Text>
        </AnimatedPressable>
        <AnimatedPressable
          haptic="selection"
          pressScale={0.94}
          onPress={() => setStatHelp('volume')}
          style={styles.statCol}
        >
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Volume</Text>
          <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
            {formatVolume(volumeKg, unit)}
          </Text>
        </AnimatedPressable>
        <AnimatedPressable
          haptic="selection"
          pressScale={0.94}
          onPress={() => setStatHelp('sets')}
          style={styles.statCol}
        >
          <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Sets</Text>
          <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
            {setsDone}
          </Text>
        </AnimatedPressable>
        <MuscleBodyMap
          mode="target"
          size="mini"
          primaryMuscles={trainedMuscles.primary}
          secondaryMuscles={trainedMuscles.secondary}
          targetColor="accent"
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          focusedCell ? { paddingBottom: 24 } : { paddingBottom: 110 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          value={activeWorkout.name}
          onChangeText={updateActiveWorkoutName}
          placeholder="Workout Name"
          placeholderTextColor={colors.textTertiary}
          style={[styles.nameInput, { color: colors.textPrimary }]}
        />

        {activeWorkout.exercises.length === 0 ? (
          <View style={[styles.emptyExCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.emptyExTitle, { color: colors.textPrimary }]}>Get started</Text>
            <Text style={[styles.emptyExSub, { color: colors.textSecondary }]}>
              Add an exercise to begin tracking sets, PREVIOUS numbers, and recovery.
            </Text>
          </View>
        ) : (
          activeWorkout.exercises.map((item) => (
            <ExerciseSetCard
              key={item.id}
              item={item}
              completedWorkouts={completedWorkouts}
              unit={unit}
              focusedCell={focusedCell}
              draftText={draftText}
              onFocusCell={(ref, txt) => {
                setFocusedCell(ref);
                setDraftText(txt);
              }}
              onToggleComplete={handleToggleComplete}
              onOpenSetType={(weId, setId, current) =>
                setSetTypeSheet({ weId, setId, current })
              }
              onOpenRestMenu={openRestForExercise}
              onOpenExerciseMenu={(weId) => setExMenuId(weId)}
              onOpenExerciseDetail={(exerciseId) =>
                router.push({ pathname: '/exercise/[id]', params: { id: exerciseId } })
              }
              onAddSet={addSetToActive}
              onChangeNote={setExerciseNoteInActive}
            />
          ))
        )}

        <AnimatedPressable
          haptic="light"
          onPress={() => setPickerMode({ open: true })}
          style={[styles.addExBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addExText}>Add Exercise</Text>
        </AnimatedPressable>

        <AnimatedPressable
          haptic="selection"
          onPress={() => setDiscardOpen(true)}
          style={[styles.discardBtn, { backgroundColor: colors.dangerSoft }]}
        >
          <Trash2 size={16} color={colors.danger} />
          <Text style={[styles.discardText, { color: colors.danger }]}>Discard Workout</Text>
        </AnimatedPressable>
      </ScrollView>

      {!focusedCell && <RestTimerBar />}

      <CustomNumericKeypad
        visible={Boolean(focusedCell)}
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        onIncrement={() => handleStep(1)}
        onDecrement={() => handleStep(-1)}
        onNext={handleNextCell}
        onDismiss={() => setFocusedCell(null)}
      />

      <ExercisePickerModal
        visible={pickerMode.open}
        title={pickerMode.replaceExId ? 'Replace Exercise' : 'Add Exercise'}
        onSelect={(exId) => {
          if (pickerMode.replaceExId) {
            replaceExerciseInActive(pickerMode.replaceExId, exId);
          } else {
            addExerciseToActive(exId);
          }
        }}
        onClose={() => setPickerMode({ open: false })}
      />

      <SetTypeSheet
        visible={Boolean(setTypeSheet)}
        currentType={setTypeSheet?.current ?? 'N'}
        onSelectType={(type) => {
          if (setTypeSheet) {
            updateSetInActive(setTypeSheet.weId, setTypeSheet.setId, { setType: type });
          }
        }}
        onRemoveSet={() => {
          if (setTypeSheet) {
            deleteSetFromActive(setTypeSheet.weId, setTypeSheet.setId);
          }
        }}
        onClose={() => setSetTypeSheet(null)}
      />

      <RestTimerWheelSheet
        visible={Boolean(restSheet)}
        exerciseName={restSheet?.exerciseName ?? 'Exercise'}
        currentSeconds={restSheet?.current ?? 90}
        onConfirm={(sec) => {
          if (restSheet) setExerciseRestInActive(restSheet.weId, sec);
        }}
        onClose={() => setRestSheet(null)}
      />

      <ActionSheetModal
        visible={Boolean(exMenuId)}
        title="Exercise Options"
        onClose={() => setExMenuId(null)}
        actions={[
          {
            label: 'Replace Exercise',
            onPress: () => exMenuId && setPickerMode({ open: true, replaceExId: exMenuId }),
          },
          {
            label: 'Remove Exercise',
            destructive: true,
            onPress: () => exMenuId && removeExerciseFromActive(exMenuId),
          },
        ]}
      />

      <ConfirmModal
        visible={discardOpen}
        title="Discard Workout?"
        message="This active workout session and all unsaved sets will be permanently discarded."
        confirmLabel="Discard"
        destructive
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          discardActiveWorkout();
          router.back();
        }}
      />

      <InfoDialogModal
        visible={Boolean(statHelp)}
        icon={<Info size={24} color={colors.accent} />}
        title={statHelp ? STAT_HELP[statHelp].title : ''}
        message={statHelp ? STAT_HELP[statHelp].message : ''}
        onClose={() => setStatHelp(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 16, fontWeight: '700' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  finishBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADII.full },
  finishText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statCol: { gap: 2, paddingVertical: 2, paddingHorizontal: 4 },
  statLabel: { fontSize: 11, fontWeight: '500' },
  statVal: { fontSize: 15, fontWeight: '700' },
  scroll: { padding: 14, gap: 12 },
  nameInput: { fontSize: 22, fontWeight: '800', paddingHorizontal: 4, paddingVertical: 2 },
  emptyExCard: {
    borderRadius: RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyExTitle: { fontSize: 17, fontWeight: '700' },
  emptyExSub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: RADII.input,
    marginTop: 4,
  },
  addExText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  discardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: RADII.input,
  },
  discardText: { fontSize: 14, fontWeight: '700' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
});
