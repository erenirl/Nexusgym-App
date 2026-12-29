import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AlarmClock, ChevronDown, Info, Plus } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseById, getExerciseLookup } from '@/data/exercises';
import { SetType } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import {
  calcCompletedSetsCount,
  calcWorkoutVolume,
  getTrainedMusclesForExercises,
  hasRoutineChanged,
} from '@/utils/calculations';
import {
  displayWeightNum,
  parseDurationInput,
  toKg,
} from '@/utils/formatters';
import { RollingNumber } from '@/components/ui/RollingNumber';
import { MuscleBodyMap } from '@/components/body/MuscleBodyMap';
import { ActiveCellRef, ExerciseSetCard } from '@/components/workout/ExerciseSetCard';
import { WorkoutElapsedText } from '@/components/workout/WorkoutElapsedText';
import { CustomNumericKeypad } from '@/components/workout/CustomNumericKeypad';
import { RestTimerBar } from '@/components/workout/RestTimerBar';
import { SetTypeSheet } from '@/components/workout/SetTypeSheet';
import { RestTimerWheelSheet } from '@/components/workout/RestTimerWheelSheet';
import { ActionSheetModal } from '@/components/ui/ActionSheetModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { InfoDialogModal } from '@/components/ui/InfoDialogModal';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

const KEEP_AWAKE_TAG = 'nexusgym-active-workout';

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const routines = useAppStore((s) => s.routines);
  const customExercises = useAppStore((s) => s.customExercises);
  const settings = useAppStore((s) => s.settings);
  const unit = settings.weightUnit;

  const removeExerciseFromActive = useAppStore((s) => s.removeExerciseFromActive);
  const addSetToActive = useAppStore((s) => s.addSetToActive);
  const updateSetInActive = useAppStore((s) => s.updateSetInActive);
  const toggleSetComplete = useAppStore((s) => s.toggleSetComplete);
  const deleteSetFromActive = useAppStore((s) => s.deleteSetFromActive);
  const setExerciseRestInActive = useAppStore((s) => s.setExerciseRestInActive);
  const setExerciseNoteInActive = useAppStore((s) => s.setExerciseNoteInActive);
  const finishActiveWorkout = useAppStore((s) => s.finishActiveWorkout);
  const discardActiveWorkout = useAppStore((s) => s.discardActiveWorkout);

  const [focusedCell, setFocusedCell] = useState<ActiveCellRef | null>(null);
  const [selectAllPending, setSelectAllPending] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [removingSet, setRemovingSet] = useState<{ weId: string; setId: string } | null>(null);
  const lastWorkoutRef = useRef(activeWorkout);
  if (activeWorkout) {
    lastWorkoutRef.current = activeWorkout;
  }
  const displayWorkout = activeWorkout ?? lastWorkoutRef.current;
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
  const [statHelp, setStatHelp] = useState<'duration' | 'volume' | 'sets' | null>(null);
  const [finishPrompt, setFinishPrompt] = useState<'empty' | 'updateRoutine' | 'saveRoutine' | null>(null);

  // Inline duration stopwatch state (Plank etc.)
  const [inlineTimer, setInlineTimer] = useState<{
    weId: string;
    setId: string;
    startedAtMs: number;
    baseSeconds: number;
  } | null>(null);
  const [inlineTick, setInlineTick] = useState(0);

  // Keep Awake support on native
  useEffect(() => {
    if (Platform.OS === 'web' || !activeWorkout || !settings.keepAwakeDuringWorkout) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [activeWorkout, settings.keepAwakeDuringWorkout]);

  // Inline duration ticker
  useEffect(() => {
    if (!inlineTimer) return;
    const tick = () => {
      setInlineTick(
        inlineTimer.baseSeconds + Math.floor((Date.now() - inlineTimer.startedAtMs) / 1000)
      );
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [inlineTimer]);

  const exerciseLookup = useMemo(
    () => getExerciseLookup(customExercises),
    [customExercises]
  );

  const sortedWorkouts = useMemo(
    () =>
      [...completedWorkouts].sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      ),
    [completedWorkouts]
  );

  const trainedMuscles = useMemo(
    () =>
      displayWorkout
        ? getTrainedMusclesForExercises(displayWorkout.exercises, exerciseLookup, true)
        : { primary: [], secondary: [] },
    [displayWorkout, exerciseLookup]
  );

  const handleFocusCell = useCallback(
    (ref: ActiveCellRef, currentText: string) => {
      const isSame =
        focusedCell &&
        focusedCell.workoutExerciseId === ref.workoutExerciseId &&
        focusedCell.setId === ref.setId &&
        focusedCell.field === ref.field;

      if (isSame) {
        // Second tap on same cell turns off overwrite-first so digits append
        setSelectAllPending(false);
        return;
      }
      setFocusedCell(ref);
      setDraftText(currentText);
      setSelectAllPending(currentText.length > 0);
    },
    [focusedCell]
  );

  const handleToggleInlineTimer = useCallback(
    (weId: string, setId: string) => {
      if (inlineTimer && inlineTimer.setId === setId) {
        const finalSec =
          inlineTimer.baseSeconds + Math.floor((Date.now() - inlineTimer.startedAtMs) / 1000);
        updateSetInActive(weId, setId, {
          durationSeconds: Math.max(1, finalSec),
          durationLogged: true,
        });
        setInlineTimer(null);
        hapticLight();
        return;
      }
      const ex = activeWorkout?.exercises.find((e) => e.id === weId);
      const st = ex?.sets.find((s) => s.id === setId);
      const base = st?.durationLogged ? st.durationSeconds ?? 0 : 0;
      setInlineTick(base);
      setInlineTimer({ weId, setId, startedAtMs: Date.now(), baseSeconds: base });
      hapticLight();
    },
    [inlineTimer, activeWorkout, updateSetInActive]
  );

  const handleToggleComplete = useCallback(
    (weId: string, setId: string) => {
      if (inlineTimer && inlineTimer.setId === setId) {
        const finalSec =
          inlineTimer.baseSeconds + Math.floor((Date.now() - inlineTimer.startedAtMs) / 1000);
        updateSetInActive(weId, setId, {
          durationSeconds: Math.max(1, finalSec),
          durationLogged: true,
        });
        setInlineTimer(null);
      }
      const res = toggleSetComplete(weId, setId);
      if (res.completed) {
        if (res.isPR && settings.livePRNotifications) hapticSuccess();
        else hapticLight();
      }
    },
    [inlineTimer, updateSetInActive, toggleSetComplete, settings.livePRNotifications]
  );

  const openRestForExercise = useCallback(
    (weId: string, current: number) => {
      const ex = activeWorkout?.exercises.find((e) => e.id === weId);
      const def = ex ? getExerciseById(ex.exerciseId, customExercises) : undefined;
      setRestSheet({ weId, current, exerciseName: def?.name ?? 'Exercise' });
    },
    [activeWorkout, customExercises]
  );

  const handleRemoveSetComplete = useCallback(
    (weId: string, setId: string) => {
      deleteSetFromActive(weId, setId);
      setRemovingSet((cur) => (cur && cur.setId === setId ? null : cur));
    },
    [deleteSetFromActive]
  );

  if (!displayWorkout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            {t.active.noActive}
          </Text>
          <AnimatedPressable
            haptic="light"
            onPress={() => router.back()}
            style={[styles.finishBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.finishText}>{t.active.goBack}</Text>
          </AnimatedPressable>
        </View>
      </SafeAreaView>
    );
  }

  const volumeKg = calcWorkoutVolume(displayWorkout.exercises);
  const setsDone = calcCompletedSetsCount(displayWorkout.exercises);

  const commitDraftValue = (ref: ActiveCellRef, raw: string) => {
    if (ref.field === 'duration') {
      const secs = parseDurationInput(raw);
      updateSetInActive(ref.workoutExerciseId, ref.setId, {
        durationSeconds: secs,
        durationLogged: raw.trim().length > 0,
      });
      return;
    }
    const parsed = parseFloat(raw);
    const val = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    if (ref.field === 'weight') {
      updateSetInActive(ref.workoutExerciseId, ref.setId, {
        weight: toKg(val, unit),
        weightLogged: raw.trim().length > 0,
      });
    } else if (ref.field === 'reps') {
      updateSetInActive(ref.workoutExerciseId, ref.setId, {
        reps: Math.round(val),
        repsLogged: raw.trim().length > 0,
      });
    } else {
      updateSetInActive(ref.workoutExerciseId, ref.setId, {
        rpe: val > 0 ? Math.min(10, Math.round(val * 2) / 2) : undefined,
      });
    }
  };

  const handleDigit = (d: string) => {
    if (!activeWorkout || !focusedCell) return;
    if (d === '.' && (draftText.includes('.') || focusedCell.field === 'duration')) return;
    if (selectAllPending) {
      const next = d === '.' ? '0.' : d;
      setSelectAllPending(false);
      setDraftText(next);
      commitDraftValue(focusedCell, next);
      return;
    }
    if (draftText.length >= 6) return;
    const next = draftText === '0' && d !== '.' ? d : draftText + d;
    setDraftText(next);
    commitDraftValue(focusedCell, next);
  };

  const handleBackspace = () => {
    if (!activeWorkout || !focusedCell) return;
    if (selectAllPending) {
      setSelectAllPending(false);
      setDraftText('');
      commitDraftValue(focusedCell, '');
      return;
    }
    const next = draftText.slice(0, -1);
    setDraftText(next);
    commitDraftValue(focusedCell, next);
  };

  const handleStep = (dir: 1 | -1) => {
    if (!activeWorkout || !focusedCell) return;
    setSelectAllPending(false);
    if (focusedCell.field === 'duration') {
      const cur = parseDurationInput(draftText);
      const next = Math.max(0, cur + dir * 15);
      const nextStr = String(next);
      setDraftText(nextStr);
      commitDraftValue(focusedCell, nextStr);
      return;
    }
    const current = parseFloat(draftText) || 0;
    const step = focusedCell.field === 'weight' ? 2.5 : focusedCell.field === 'rpe' ? 0.5 : 1;
    const nextVal = Math.max(0, Math.round((current + dir * step) * 10) / 10);
    const nextStr = String(nextVal);
    setDraftText(nextStr);
    commitDraftValue(focusedCell, nextStr);
  };

  const handleNextCell = () => {
    if (!activeWorkout || !focusedCell) return;
    const ex = activeWorkout.exercises.find((e) => e.id === focusedCell.workoutExerciseId);
    if (!ex) {
      setFocusedCell(null);
      return;
    }
    const def = getExerciseById(ex.exerciseId, customExercises);
    const order: ('weight' | 'reps' | 'rpe' | 'duration')[] =
      def?.trackingType === 'duration'
        ? ['duration']
        : def?.trackingType === 'bodyweight_reps'
        ? settings.rpeTracking
          ? ['reps', 'rpe']
          : ['reps']
        : settings.rpeTracking
        ? ['weight', 'reps', 'rpe']
        : ['weight', 'reps'];

    const fIdx = order.indexOf(focusedCell.field);
    if (fIdx >= 0 && fIdx < order.length - 1) {
      const nf = order[fIdx + 1];
      const st = ex.sets.find((s) => s.id === focusedCell.setId);
      const valStr =
        nf === 'reps'
          ? String(st?.repsLogged ? st.reps : st?.placeholderReps ?? '')
          : nf === 'rpe'
          ? st?.rpe
            ? String(st.rpe)
            : ''
          : nf === 'weight'
          ? (() => {
              const raw = st?.weightLogged ? st.weight : st?.placeholderWeight ?? 0;
              const disp = displayWeightNum(raw, unit);
              return disp > 0 ? String(disp) : '';
            })()
          : '';
      setFocusedCell({ ...focusedCell, field: nf });
      setDraftText(valStr);
      setSelectAllPending(valStr.length > 0);
      return;
    }
    const sIdx = ex.sets.findIndex((s) => s.id === focusedCell.setId);
    if (sIdx < ex.sets.length - 1) {
      const ns = ex.sets[sIdx + 1];
      const firstField = order[0];
      const raw = ns.weightLogged ? ns.weight : ns.placeholderWeight ?? 0;
      const disp = displayWeightNum(raw, unit);
      const valStr =
        firstField === 'weight'
          ? disp > 0
            ? String(disp)
            : ''
          : firstField === 'reps'
          ? String(ns.repsLogged ? ns.reps : ns.placeholderReps ?? '')
          : '';
      setFocusedCell({ workoutExerciseId: ex.id, setId: ns.id, field: firstField });
      setDraftText(valStr);
      setSelectAllPending(valStr.length > 0);
    } else {
      setFocusedCell(null);
      setSelectAllPending(false);
    }
  };

  const completeAndNavigate = (opts?: { updateRoutine?: boolean; saveAsNewRoutine?: boolean }) => {
    if (!activeWorkout) return;
    setFinishPrompt(null);
    const id = finishActiveWorkout(opts);
    if (id) {
      hapticSuccess();
      router.replace({ pathname: '/workout-complete', params: { id } });
    }
  };

  const handleFinishPress = () => {
    if (!activeWorkout) return;
    setFocusedCell(null);
    setSelectAllPending(false);
    if (setsDone === 0) {
      setFinishPrompt('empty');
      return;
    }
    if (activeWorkout.routineId) {
      const sourceRoutine = routines.find((r) => r.id === activeWorkout.routineId);
      if (sourceRoutine && hasRoutineChanged(activeWorkout, sourceRoutine)) {
        setFinishPrompt('updateRoutine');
        return;
      }
      completeAndNavigate();
    } else {
      setFinishPrompt('saveRoutine');
    }
  };

  const statHelpData =
    statHelp === 'duration'
      ? { title: t.active.duration, message: t.active.durationHelp }
      : statHelp === 'volume'
      ? { title: t.active.volume, message: t.active.volumeHelp }
      : { title: t.active.sets, message: t.active.setsHelp };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <AnimatedPressable
          haptic="light"
          onPress={() => router.back()}
          style={styles.topLeftBtn}
          accessibilityLabel={t.common.back}
        >
          <ChevronDown size={24} color={colors.textPrimary} />
          <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
            {t.active.logWorkout}
          </Text>
        </AnimatedPressable>

        <View style={styles.topRight}>
          <AnimatedPressable
            haptic="selection"
            onPress={() => router.push('/clock')}
            style={styles.clockBtn}
            accessibilityLabel={t.clock.title}
          >
            <AlarmClock size={22} color={colors.textPrimary} />
          </AnimatedPressable>
          <AnimatedPressable
            haptic="light"
            onPress={handleFinishPress}
            style={[styles.finishBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.finishText}>{t.active.finish}</Text>
          </AnimatedPressable>
        </View>
      </View>

      {/* Live Stats Header */}
      <View style={[styles.statsBar, { borderBottomColor: colors.border }]}>
        <AnimatedPressable
          haptic="selection"
          onPress={() => setStatHelp('duration')}
          style={styles.statCol}
        >
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t.active.duration}
          </Text>
          <WorkoutElapsedText startedAt={displayWorkout.startedAt} style={styles.statVal} />
        </AnimatedPressable>
        <AnimatedPressable
          haptic="selection"
          onPress={() => setStatHelp('volume')}
          style={styles.statCol}
        >
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t.active.volume}
          </Text>
          <RollingNumber
            value={Math.round(displayWeightNum(volumeKg, unit))}
            suffix={` ${unit}`}
            formatSpaced
            lineHeight={20}
            style={[styles.statVal, { color: colors.textPrimary }]}
          />
        </AnimatedPressable>
        <AnimatedPressable
          haptic="selection"
          onPress={() => setStatHelp('sets')}
          style={styles.statCol}
        >
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
            {t.active.sets}
          </Text>
          <RollingNumber
            value={setsDone}
            lineHeight={20}
            style={[styles.statVal, { color: colors.textPrimary }]}
          />
        </AnimatedPressable>
        <MuscleBodyMap
          mode="target"
          size="mini"
          primaryMuscles={trainedMuscles.primary}
          secondaryMuscles={trainedMuscles.secondary}
          targetColor="accent"
        />
      </View>

      {/* Borderless Edge-to-Edge Exercises List */}
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          focusedCell ? { paddingBottom: 24 } : { paddingBottom: 96 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {displayWorkout.exercises.length === 0 ? (
          <View style={styles.emptyExWrap}>
            <Text style={[styles.emptyExTitle, { color: colors.textPrimary }]}>
              {t.active.getStarted}
            </Text>
            <Text style={[styles.emptyExSub, { color: colors.textSecondary }]}>
              {t.active.getStartedSub}
            </Text>
          </View>
        ) : (
          displayWorkout.exercises.map((item) => (
            <ExerciseSetCard
              key={item.id}
              item={item}
              sortedWorkouts={sortedWorkouts}
              unit={unit}
              showRpe={settings.rpeTracking}
              showInlineTimer={settings.inlineTimerEnabled}
              runningTimerSetId={inlineTimer?.setId ?? null}
              liveTimerSeconds={inlineTick}
              focusedCell={focusedCell}
              selectAllPending={selectAllPending}
              draftText={draftText}
              onFocusCell={handleFocusCell}
              onToggleInlineTimer={handleToggleInlineTimer}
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
              removingSetId={removingSet?.weId === item.id ? removingSet.setId : null}
              onRemoveSetComplete={handleRemoveSetComplete}
            />
          ))
        )}

        {/* Exact Bottom Bar (picture 5) */}
        <View style={styles.bottomActions}>
          <AnimatedPressable
            haptic="light"
            onPress={() =>
              router.push({
                pathname: '/exercise-picker',
                params: { mode: 'multi', target: 'active' },
              })
            }
            style={[styles.addExBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.addExText}>{t.active.addExercise}</Text>
          </AnimatedPressable>

          <View style={styles.bottomRow}>
            <AnimatedPressable
              haptic="selection"
              onPress={() => router.push('/workout-settings')}
              style={[styles.bottomSecBtn, { backgroundColor: colors.card }]}
            >
              <Text style={[styles.bottomSecText, { color: colors.textPrimary }]}>
                {t.common.settings}
              </Text>
            </AnimatedPressable>

            <AnimatedPressable
              haptic="selection"
              onPress={() => setDiscardOpen(true)}
              style={[styles.bottomSecBtn, { backgroundColor: colors.card }]}
            >
              <Text style={[styles.bottomSecText, { color: colors.danger }]}>
                {t.active.discardWorkout}
              </Text>
            </AnimatedPressable>
          </View>
        </View>
      </ScrollView>

      {!focusedCell && <RestTimerBar />}

      <CustomNumericKeypad
        visible={Boolean(focusedCell)}
        onDigit={handleDigit}
        onBackspace={handleBackspace}
        onIncrement={() => handleStep(1)}
        onDecrement={() => handleStep(-1)}
        onNext={handleNextCell}
        onDismiss={() => {
          setFocusedCell(null);
          setSelectAllPending(false);
        }}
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
            if (focusedCell?.setId === setTypeSheet.setId) {
              setFocusedCell(null);
              setSelectAllPending(false);
            }
            setRemovingSet({ weId: setTypeSheet.weId, setId: setTypeSheet.setId });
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
        title={t.active.exerciseOptions}
        onClose={() => setExMenuId(null)}
        actions={[
          {
            label: t.active.replaceExercise,
            onPress: () => {
              if (exMenuId) {
                router.push({
                  pathname: '/exercise-picker',
                  params: { mode: 'replace', replaceExId: exMenuId },
                });
              }
            },
          },
          {
            label: t.active.removeExercise,
            destructive: true,
            onPress: () => exMenuId && removeExerciseFromActive(exMenuId),
          },
        ]}
      />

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
          router.back();
        }}
      />

      {/* Empty Workout Guard (0 completed sets) */}
      <BottomSheetModal
        visible={finishPrompt === 'empty'}
        title={t.active.noSetsTitle}
        subtitle={t.active.noSetsMsg}
        onClose={() => setFinishPrompt(null)}
      >
        <View style={styles.promptStack}>
          <AnimatedPressable
            haptic="light"
            onPress={() => setFinishPrompt(null)}
            style={[styles.promptBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.promptBtnText, { color: '#FFFFFF' }]}>
              {t.active.keepLogging}
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            onPress={() => {
              setFinishPrompt(null);
              discardActiveWorkout();
              router.back();
            }}
            style={[styles.promptBtn, { backgroundColor: colors.tertiarySurface }]}
          >
            <Text style={[styles.promptBtnText, { color: colors.danger }]}>
              {t.active.discardWorkout}
            </Text>
          </AnimatedPressable>
        </View>
      </BottomSheetModal>

      {/* Post-Finish Update Routine? */}
      <BottomSheetModal
        visible={finishPrompt === 'updateRoutine'}
        title={t.active.updateRoutineTitle}
        subtitle={t.active.updateRoutineMsg}
        onClose={() => setFinishPrompt(null)}
      >
        <View style={styles.promptStack}>
          <AnimatedPressable
            haptic="light"
            onPress={() => completeAndNavigate({ updateRoutine: true })}
            style={[styles.promptBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.promptBtnText, { color: '#FFFFFF' }]}>
              {t.active.updateRoutine}
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            onPress={() => completeAndNavigate({ updateRoutine: false })}
            style={[styles.promptBtn, { backgroundColor: colors.tertiarySurface }]}
          >
            <Text style={[styles.promptBtnText, { color: colors.textPrimary }]}>
              {t.active.keepOriginal}
            </Text>
          </AnimatedPressable>
        </View>
      </BottomSheetModal>

      {/* Post-Finish Save as Routine? */}
      <BottomSheetModal
        visible={finishPrompt === 'saveRoutine'}
        title={t.active.saveAsRoutineTitle}
        subtitle={t.active.saveAsRoutineMsg}
        onClose={() => setFinishPrompt(null)}
      >
        <View style={styles.promptStack}>
          <AnimatedPressable
            haptic="light"
            onPress={() => completeAndNavigate({ saveAsNewRoutine: true })}
            style={[styles.promptBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.promptBtnText, { color: '#FFFFFF' }]}>
              {t.active.saveAsRoutine}
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            haptic="selection"
            onPress={() => completeAndNavigate({ saveAsNewRoutine: false })}
            style={[styles.promptBtn, { backgroundColor: colors.tertiarySurface }]}
          >
            <Text style={[styles.promptBtnText, { color: colors.textPrimary }]}>
              {t.active.justFinish}
            </Text>
          </AnimatedPressable>
        </View>
      </BottomSheetModal>

      <InfoDialogModal
        visible={Boolean(statHelp)}
        icon={<Info size={24} color={colors.accent} />}
        title={statHelpData.title}
        message={statHelpData.message}
        buttonLabel={t.common.ok}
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
  topLeftBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topTitle: { fontSize: 17, fontWeight: '600', includeFontPadding: false },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  clockBtn: { padding: 4 },
  finishBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  finishText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', includeFontPadding: false },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statCol: { gap: 2, paddingVertical: 2 },
  statLabel: { fontSize: 11, fontWeight: '500' },
  statVal: { fontSize: 15, fontWeight: '700' },
  scroll: { paddingTop: 14, gap: 6 },
  emptyExWrap: { paddingHorizontal: 28, paddingVertical: 40, alignItems: 'center', gap: 6 },
  emptyExTitle: { fontSize: 18, fontWeight: '700' },
  emptyExSub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  bottomActions: { paddingHorizontal: 14, gap: 10, marginTop: 6 },
  addExBtn: {
    height: 46,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addExText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', includeFontPadding: false },
  bottomRow: { flexDirection: 'row', gap: 10 },
  bottomSecBtn: {
    flex: 1,
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSecText: { fontSize: 15, fontWeight: '600', includeFontPadding: false },
  promptStack: { gap: 10, paddingTop: 4 },
  promptBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptBtnText: { fontSize: 15, fontWeight: '700', includeFontPadding: false },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
});
