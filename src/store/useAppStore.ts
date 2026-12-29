import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  ActiveWorkout,
  AppSettings,
  BodyMeasurement,
  CompletedWorkout,
  ExerciseDefinition,
  GymCheckIn,
  RestTimerState,
  Routine,
  RoutineExercise,
  SetType,
  StopwatchState,
  UserProfile,
  WeeklyPlanDay,
  WorkoutExercise,
  WorkoutSet,
} from '@/types';
import { getExerciseById, getExerciseLookup } from '@/data/exercises';
import {
  createSeedCheckIns,
  createSeedMeasurements,
  createSeedRoutines,
  createSeedWorkouts,
  SEED_USER,
  SEED_WEEKLY_PLAN,
} from '@/data/seedData';
import { flushStorage, STORAGE_KEYS, storageAdapter } from '@/services/storageAdapter';
import {
  calcCompletedSetsCount,
  calcWorkoutVolume,
  computeWorkoutNewPRCount,
  recomputeExerciseSetPRs,
} from '@/utils/calculations';
import { createId, parseMinRepRange } from '@/utils/formatters';

interface AppState {
  hasHydrated: boolean;
  isAuthenticated: boolean;
  user: UserProfile;
  settings: AppSettings;
  routines: Routine[];
  completedWorkouts: CompletedWorkout[];
  activeWorkout: ActiveWorkout | null;
  lastFinishedWorkoutId: string | null;
  restTimer: RestTimerState;
  stopwatch: StopwatchState;
  measurements: BodyMeasurement[];
  checkIns: GymCheckIn[];
  weeklyPlan: WeeklyPlanDay[];
  customExercises: ExerciseDefinition[];
  pendingRoutineExerciseIds: string[];

  setHasHydrated: (v: boolean) => void;
  addCustomExercise: (exercise: ExerciseDefinition) => void;
  setPendingRoutineExerciseIds: (ids: string[]) => void;
  consumePendingRoutineExerciseIds: () => string[];

  login: (email?: string, rememberMe?: boolean) => void;
  signup: (name: string, email: string, memberCode?: string) => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;

  startWorkoutFromRoutine: (routineId: string) => void;
  startEmptyWorkout: (name?: string) => void;
  updateActiveWorkoutName: (name: string) => void;
  addExerciseToActive: (exerciseId: string) => void;
  addExercisesToActive: (exerciseIds: string[]) => void;
  replaceExerciseInActive: (workoutExerciseId: string, newExerciseId: string) => void;
  removeExerciseFromActive: (workoutExerciseId: string) => void;
  addSetToActive: (workoutExerciseId: string) => void;
  updateSetInActive: (
    workoutExerciseId: string,
    setId: string,
    patch: Partial<
      Pick<
        WorkoutSet,
        | 'weight'
        | 'reps'
        | 'durationSeconds'
        | 'rpe'
        | 'setType'
        | 'weightLogged'
        | 'repsLogged'
        | 'durationLogged'
      >
    >
  ) => void;
  toggleSetComplete: (
    workoutExerciseId: string,
    setId: string
  ) => { completed: boolean; isPR: boolean };
  deleteSetFromActive: (workoutExerciseId: string, setId: string) => void;
  setExerciseRestInActive: (workoutExerciseId: string, restSeconds: number) => void;
  setExerciseNoteInActive: (workoutExerciseId: string, notes: string) => void;

  startRestTimer: (seconds: number, exerciseName: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;

  startStopwatch: () => void;
  pauseStopwatch: () => void;
  resetStopwatch: () => void;

  finishActiveWorkout: (options?: {
    updateRoutine?: boolean;
    saveAsNewRoutine?: boolean;
  }) => string | null;
  discardActiveWorkout: () => void;

  saveRoutine: (routine: Routine) => void;
  deleteRoutine: (routineId: string) => void;
  duplicateRoutine: (routineId: string) => void;
  saveWorkoutAsRoutine: (workoutId: string) => Routine | null;

  addMeasurement: (entry: Omit<BodyMeasurement, 'id'>) => void;
  deleteMeasurement: (id: string) => void;

  logCheckIn: (method: 'NFC' | 'QR', gateName: string) => GymCheckIn;
  updateWeeklyPlanDay: (dayIndex: number, patch: Partial<WeeklyPlanDay>) => void;
  resetDemoData: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'system',
  weightUnit: 'kg',
  language: 'en',
  defaultRestSeconds: 120,
  rememberMe: true,
  rpeTracking: false,
  inlineTimerEnabled: true,
  livePRNotifications: true,
  keepAwakeDuringWorkout: false,
};

const EMPTY_REST_TIMER: RestTimerState = {
  active: false,
  endTimeMs: null,
  totalSeconds: 90,
  exerciseName: '',
};

const EMPTY_STOPWATCH: StopwatchState = {
  running: false,
  startedAtMs: null,
  accumulatedMs: 0,
};

function initialSeed() {
  return {
    isAuthenticated: false,
    user: SEED_USER,
    settings: DEFAULT_SETTINGS,
    routines: createSeedRoutines(),
    completedWorkouts: createSeedWorkouts(),
    activeWorkout: null as ActiveWorkout | null,
    lastFinishedWorkoutId: null as string | null,
    restTimer: EMPTY_REST_TIMER,
    stopwatch: EMPTY_STOPWATCH,
    measurements: createSeedMeasurements(),
    checkIns: createSeedCheckIns(),
    weeklyPlan: SEED_WEEKLY_PLAN,
    customExercises: [] as ExerciseDefinition[],
    pendingRoutineExerciseIds: [] as string[],
  };
}

function buildWorkoutExerciseFromHistory(
  exerciseId: string,
  state: AppState
): WorkoutExercise | null {
  const def = getExerciseById(exerciseId, state.customExercises);
  if (!def) return null;
  const restSeconds =
    def.trackingType === 'duration'
      ? 0
      : def.defaultRestSeconds || state.settings.defaultRestSeconds;

  const lastWorkout = [...state.completedWorkouts]
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .find((w) => w.exercises.some((e) => e.exerciseId === exerciseId));
  const prevSets = lastWorkout?.exercises
    .find((e) => e.exerciseId === exerciseId)
    ?.sets.filter((st) => st.completed);

  const sets: WorkoutSet[] =
    prevSets && prevSets.length > 0
      ? prevSets.map((ps) => ({
          id: createId('ws'),
          setType: ps.setType,
          weight: 0,
          reps: 0,
          durationSeconds: undefined,
          placeholderWeight: ps.weight,
          placeholderReps: ps.reps,
          placeholderDurationSeconds: ps.durationSeconds ?? 60,
          weightLogged: false,
          repsLogged: false,
          durationLogged: false,
          completed: false,
          targetRepRange: ps.targetRepRange || '8-12',
        }))
      : def.trackingType === 'duration'
      ? [
          {
            id: createId('ws'),
            setType: 'N',
            weight: 0,
            reps: 0,
            durationSeconds: undefined,
            placeholderDurationSeconds: 60,
            durationLogged: false,
            completed: false,
          },
        ]
      : [0, 1, 2].map(() => ({
          id: createId('ws'),
          setType: 'N' as SetType,
          weight: 0,
          reps: 0,
          placeholderWeight: def.trackingType === 'bodyweight_reps' ? 0 : 20,
          placeholderReps: 10,
          weightLogged: false,
          repsLogged: false,
          completed: false,
          targetRepRange: '8-12',
        }));

  return {
    id: createId('we'),
    exerciseId,
    restSeconds,
    notes: '',
    sets,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      ...initialSeed(),

      setHasHydrated: (v) => set({ hasHydrated: v }),

      addCustomExercise: (exercise) =>
        set((s) => {
          if (getExerciseById(exercise.id, s.customExercises)) return {};
          return { customExercises: [exercise, ...s.customExercises] };
        }),

      setPendingRoutineExerciseIds: (ids) => set({ pendingRoutineExerciseIds: ids }),

      consumePendingRoutineExerciseIds: () => {
        const ids = get().pendingRoutineExerciseIds;
        if (ids.length > 0) set({ pendingRoutineExerciseIds: [] });
        return ids;
      },

      login: (email, rememberMe) => {
        set((s) => ({
          isAuthenticated: true,
          user: email ? { ...s.user, email } : s.user,
          settings:
            rememberMe !== undefined ? { ...s.settings, rememberMe } : s.settings,
        }));
        void flushStorage();
      },

      signup: (name, email, memberCode) => {
        set((s) => {
          const cleanName = name.trim() || s.user.name;
          const initials =
            cleanName
              .split(/\s+/)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('')
              .slice(0, 2) || 'NX';
          const handle = cleanName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_|_$/g, '');
          return {
            isAuthenticated: true,
            user: {
              ...s.user,
              name: cleanName,
              email: email.trim() || s.user.email,
              username: handle || s.user.username,
              memberId: memberCode?.trim() || s.user.memberId,
              avatarInitials: initials,
            },
          };
        });
        void flushStorage();
      },

      logout: () => {
        set({ isAuthenticated: false });
        void flushStorage();
      },

      updateProfile: (patch) =>
        set((s) => {
          const updated = { ...s.user, ...patch };
          if (patch.name) {
            updated.avatarInitials =
              patch.name
                .trim()
                .split(/\s+/)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('')
                .slice(0, 2) || 'NX';
          }
          return { user: updated };
        }),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      startWorkoutFromRoutine: (routineId) => {
        const s = get();
        const routine = s.routines.find((r) => r.id === routineId);
        if (!routine) return;
        const lookup = getExerciseLookup(s.customExercises);
        const exercises: WorkoutExercise[] = routine.exercises.map((re) => {
          const def = lookup[re.exerciseId];
          return {
            id: createId('we'),
            exerciseId: re.exerciseId,
            restSeconds: re.restSeconds,
            notes: '',
            sets: re.sets.map((st) => ({
              id: createId('ws'),
              setType: st.setType,
              weight: 0,
              reps: 0,
              durationSeconds: undefined,
              placeholderWeight: st.targetWeight,
              placeholderReps: st.targetReps,
              placeholderDurationSeconds:
                st.targetDurationSeconds ?? (def?.trackingType === 'duration' ? 60 : undefined),
              weightLogged: false,
              repsLogged: false,
              durationLogged: false,
              completed: false,
              targetRepRange: st.targetRepRange,
            })),
          };
        });
        set({
          activeWorkout: {
            id: createId('aw'),
            name: routine.name,
            routineId: routine.id,
            startedAt: new Date().toISOString(),
            exercises,
            notes: '',
          },
          restTimer: EMPTY_REST_TIMER,
        });
      },

      startEmptyWorkout: (name = 'Quick Workout') =>
        set({
          activeWorkout: {
            id: createId('aw'),
            name,
            startedAt: new Date().toISOString(),
            exercises: [],
            notes: '',
          },
          restTimer: EMPTY_REST_TIMER,
        }),

      updateActiveWorkoutName: (name) =>
        set((s) =>
          s.activeWorkout ? { activeWorkout: { ...s.activeWorkout, name } } : {}
        ),

      addExerciseToActive: (exerciseId) => {
        get().addExercisesToActive([exerciseId]);
      },

      addExercisesToActive: (exerciseIds) =>
        set((s) => {
          if (!s.activeWorkout || exerciseIds.length === 0) return {};
          const additions: WorkoutExercise[] = [];
          for (const exId of exerciseIds) {
            const built = buildWorkoutExerciseFromHistory(exId, s);
            if (built) additions.push(built);
          }
          if (additions.length === 0) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: [...s.activeWorkout.exercises, ...additions],
            },
          };
        }),

      replaceExerciseInActive: (workoutExerciseId, newExerciseId) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          const def = getExerciseById(newExerciseId, s.customExercises);
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) =>
                ex.id === workoutExerciseId
                  ? {
                      ...ex,
                      exerciseId: newExerciseId,
                      restSeconds:
                        def?.trackingType === 'duration'
                          ? 0
                          : def?.defaultRestSeconds ?? ex.restSeconds,
                      sets: ex.sets.map((st) => ({
                        ...st,
                        completed: false,
                        isPR: false,
                      })),
                    }
                  : ex
              ),
            },
          };
        }),

      removeExerciseFromActive: (workoutExerciseId) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.filter(
                (ex) => ex.id !== workoutExerciseId
              ),
            },
          };
        }),

      addSetToActive: (workoutExerciseId) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) => {
                if (ex.id !== workoutExerciseId) return ex;
                const last = ex.sets[ex.sets.length - 1];
                const newSet: WorkoutSet = {
                  id: createId('ws'),
                  setType: last?.setType === 'W' ? 'N' : (last?.setType ?? 'N'),
                  weight: 0,
                  reps: 0,
                  durationSeconds: undefined,
                  placeholderWeight: last?.weightLogged ? last.weight : (last?.placeholderWeight ?? 0),
                  placeholderReps: last?.repsLogged ? last.reps : (last?.placeholderReps ?? 10),
                  placeholderDurationSeconds: last?.durationLogged
                    ? last.durationSeconds
                    : last?.placeholderDurationSeconds,
                  weightLogged: false,
                  repsLogged: false,
                  durationLogged: false,
                  completed: false,
                  targetRepRange: last?.targetRepRange ?? '8-12',
                };
                return { ...ex, sets: [...ex.sets, newSet] };
              }),
            },
          };
        }),

      updateSetInActive: (workoutExerciseId, setId, patch) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) => {
                if (ex.id !== workoutExerciseId) return ex;
                const updatedSets = ex.sets.map((st) =>
                  st.id === setId ? { ...st, ...patch } : st
                );
                return {
                  ...ex,
                  sets: recomputeExerciseSetPRs(
                    ex.exerciseId,
                    updatedSets,
                    s.completedWorkouts,
                    s.settings.livePRNotifications
                  ),
                };
              }),
            },
          };
        }),

      toggleSetComplete: (workoutExerciseId, setId) => {
        const state = get();
        if (!state.activeWorkout) return { completed: false, isPR: false };
        const ex = state.activeWorkout.exercises.find((e) => e.id === workoutExerciseId);
        const targetIdx = ex?.sets.findIndex((st) => st.id === setId) ?? -1;
        const target = ex && targetIdx >= 0 ? ex.sets[targetIdx] : undefined;
        if (!ex || !target) return { completed: false, isPR: false };

        const def = getExerciseById(ex.exerciseId, state.customExercises);
        const nextCompleted = !target.completed;

        let resolvedSet: WorkoutSet = { ...target, completed: nextCompleted };

        if (nextCompleted) {
          // Smart autofill from prior completed set in SAME session first,
          // then min of targetRepRange, then placeholder values.
          const priorCompleted = ex.sets
            .slice(0, targetIdx)
            .filter((st) => st.completed);
          const lastDone = priorCompleted[priorCompleted.length - 1];

          if (def?.trackingType === 'duration') {
            const finalDur =
              target.durationLogged && (target.durationSeconds ?? 0) > 0
                ? target.durationSeconds!
                : lastDone?.durationSeconds ?? target.placeholderDurationSeconds ?? 60;
            resolvedSet = {
              ...resolvedSet,
              durationSeconds: finalDur,
              durationLogged: true,
              completedAt: new Date().toISOString(),
            };
          } else {
            const minRange = parseMinRepRange(target.targetRepRange);
            const finalReps =
              target.repsLogged && target.reps > 0
                ? target.reps
                : lastDone && lastDone.reps > 0
                ? lastDone.reps
                : minRange ?? target.placeholderReps ?? 10;

            const finalWeight =
              def?.trackingType === 'bodyweight_reps'
                ? 0
                : target.weightLogged
                ? target.weight
                : lastDone && lastDone.weight > 0
                ? lastDone.weight
                : target.placeholderWeight ?? 0;

            resolvedSet = {
              ...resolvedSet,
              weight: finalWeight,
              reps: finalReps,
              weightLogged: def?.trackingType !== 'bodyweight_reps',
              repsLogged: true,
              completedAt: new Date().toISOString(),
            };
          }
        } else {
          resolvedSet = {
            ...resolvedSet,
            completedAt: undefined,
            isPR: false,
          };
        }

        const rawSets = ex.sets.map((st) => (st.id === setId ? resolvedSet : st));
        const recomputedSets = recomputeExerciseSetPRs(
          ex.exerciseId,
          rawSets,
          state.completedWorkouts,
          state.settings.livePRNotifications
        );
        const finalTarget = recomputedSets[targetIdx];
        const isPR = Boolean(finalTarget?.isPR);

        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((item) =>
                item.id !== workoutExerciseId ? item : { ...item, sets: recomputedSets }
              ),
            },
            restTimer:
              nextCompleted && ex.restSeconds > 0
                ? {
                    active: true,
                    endTimeMs: Date.now() + ex.restSeconds * 1000,
                    totalSeconds: ex.restSeconds,
                    exerciseName: def?.name ?? 'Exercise',
                  }
                : s.restTimer,
          };
        });

        return { completed: nextCompleted, isPR };
      },

      deleteSetFromActive: (workoutExerciseId, setId) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) => {
                if (ex.id !== workoutExerciseId) return ex;
                const filtered = ex.sets.filter((st) => st.id !== setId);
                return {
                  ...ex,
                  sets: recomputeExerciseSetPRs(
                    ex.exerciseId,
                    filtered,
                    s.completedWorkouts,
                    s.settings.livePRNotifications
                  ),
                };
              }),
            },
          };
        }),

      setExerciseRestInActive: (workoutExerciseId, restSeconds) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) =>
                ex.id === workoutExerciseId ? { ...ex, restSeconds } : ex
              ),
            },
          };
        }),

      setExerciseNoteInActive: (workoutExerciseId, notes) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) =>
                ex.id === workoutExerciseId ? { ...ex, notes } : ex
              ),
            },
          };
        }),

      startRestTimer: (seconds, exerciseName) =>
        set({
          restTimer: {
            active: true,
            endTimeMs: Date.now() + Math.max(5, seconds) * 1000,
            totalSeconds: Math.max(5, seconds),
            exerciseName,
          },
        }),

      adjustRestTimer: (deltaSeconds) =>
        set((s) => {
          if (!s.restTimer.active || !s.restTimer.endTimeMs) return {};
          const nextEnd = s.restTimer.endTimeMs + deltaSeconds * 1000;
          if (nextEnd <= Date.now()) {
            return { restTimer: EMPTY_REST_TIMER };
          }
          return {
            restTimer: {
              ...s.restTimer,
              endTimeMs: nextEnd,
              totalSeconds: Math.max(
                s.restTimer.totalSeconds,
                Math.ceil((nextEnd - Date.now()) / 1000)
              ),
            },
          };
        }),

      stopRestTimer: () => set({ restTimer: EMPTY_REST_TIMER }),

      startStopwatch: () =>
        set((s) =>
          s.stopwatch.running
            ? {}
            : { stopwatch: { ...s.stopwatch, running: true, startedAtMs: Date.now() } }
        ),

      pauseStopwatch: () =>
        set((s) => {
          if (!s.stopwatch.running || !s.stopwatch.startedAtMs) return {};
          const extra = Math.max(0, Date.now() - s.stopwatch.startedAtMs);
          return {
            stopwatch: {
              running: false,
              startedAtMs: null,
              accumulatedMs: s.stopwatch.accumulatedMs + extra,
            },
          };
        }),

      resetStopwatch: () => set({ stopwatch: EMPTY_STOPWATCH }),

      finishActiveWorkout: (options) => {
        const s = get();
        if (!s.activeWorkout) return null;

        // Strip unchecked sets and exercises with 0 completed sets
        const cleanedExercises: WorkoutExercise[] = s.activeWorkout.exercises
          .map((ex) => ({
            ...ex,
            sets: ex.sets.filter((st) => st.completed),
          }))
          .filter((ex) => ex.sets.length > 0);

        if (cleanedExercises.length === 0) return null;

        const now = Date.now();
        const startedMs = new Date(s.activeWorkout.startedAt).getTime();
        const durationSeconds = Math.max(60, Math.round((now - startedMs) / 1000));
        const newPRCount = computeWorkoutNewPRCount(cleanedExercises, s.completedWorkouts);
        const completed: CompletedWorkout = {
          id: createId('wk'),
          userId: s.user.id,
          name: s.activeWorkout.name.trim() || 'Workout',
          routineId: s.activeWorkout.routineId,
          startedAt: s.activeWorkout.startedAt,
          completedAt: new Date(now).toISOString(),
          durationSeconds,
          totalVolumeKg: calcWorkoutVolume(cleanedExercises),
          completedSetsCount: calcCompletedSetsCount(cleanedExercises),
          newPRCount,
          exercises: cleanedExercises,
          notes: s.activeWorkout.notes,
        };

        let nextRoutines = s.routines;
        if (options?.updateRoutine && s.activeWorkout.routineId) {
          const targetId = s.activeWorkout.routineId;
          nextRoutines = s.routines.map((rt) =>
            rt.id !== targetId
              ? rt
              : {
                  ...rt,
                  updatedAt: new Date(now).toISOString(),
                  exercises: cleanedExercises.map((ex) => ({
                    id: createId('re'),
                    exerciseId: ex.exerciseId,
                    restSeconds: ex.restSeconds,
                    notes: '',
                    sets: ex.sets.map((st) => ({
                      id: createId('rs'),
                      setType: st.setType,
                      targetWeight: st.weight,
                      targetReps: st.reps,
                      targetRepRange: st.targetRepRange || (st.reps > 0 ? String(st.reps) : '8-12'),
                      targetDurationSeconds: st.durationSeconds,
                    })),
                  })),
                }
          );
        } else if (options?.saveAsNewRoutine && !s.activeWorkout.routineId) {
          const newRt: Routine = {
            id: createId('rt'),
            name: completed.name,
            subtitle: `${cleanedExercises.length} exercises`,
            splitTag: 'Custom',
            createdAt: new Date(now).toISOString(),
            updatedAt: new Date(now).toISOString(),
            exercises: cleanedExercises.map((ex) => ({
              id: createId('re'),
              exerciseId: ex.exerciseId,
              restSeconds: ex.restSeconds,
              notes: '',
              sets: ex.sets.map((st) => ({
                id: createId('rs'),
                setType: st.setType,
                targetWeight: st.weight,
                targetReps: st.reps,
                targetRepRange: st.targetRepRange || (st.reps > 0 ? String(st.reps) : '8-12'),
                targetDurationSeconds: st.durationSeconds,
              })),
            })),
          };
          nextRoutines = [newRt, ...s.routines];
        }

        set({
          completedWorkouts: [...s.completedWorkouts, completed],
          routines: nextRoutines,
          activeWorkout: null,
          lastFinishedWorkoutId: completed.id,
          restTimer: EMPTY_REST_TIMER,
          stopwatch: EMPTY_STOPWATCH,
        });
        void flushStorage();
        return completed.id;
      },

      discardActiveWorkout: () => {
        set({
          activeWorkout: null,
          restTimer: EMPTY_REST_TIMER,
          stopwatch: EMPTY_STOPWATCH,
        });
        void flushStorage();
      },

      saveRoutine: (routine) => {
        set((s) => {
          const exists = s.routines.some((r) => r.id === routine.id);
          const stamped = { ...routine, updatedAt: new Date().toISOString() };
          return {
            routines: exists
              ? s.routines.map((r) => (r.id === routine.id ? stamped : r))
              : [stamped, ...s.routines],
          };
        });
        void flushStorage();
      },

      deleteRoutine: (routineId) => {
        set((s) => ({
          routines: s.routines.filter((r) => r.id !== routineId),
        }));
        void flushStorage();
      },

      duplicateRoutine: (routineId) =>
        set((s) => {
          const src = s.routines.find((r) => r.id === routineId);
          if (!src) return {};
          const copy: Routine = {
            ...src,
            id: createId('rt'),
            name: `${src.name} (Copy)`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            exercises: src.exercises.map((ex) => ({
              ...ex,
              id: createId('re'),
              sets: ex.sets.map((st) => ({ ...st, id: createId('rs') })),
            })),
          };
          return { routines: [copy, ...s.routines] };
        }),

      saveWorkoutAsRoutine: (workoutId) => {
        const w = get().completedWorkouts.find((x) => x.id === workoutId);
        if (!w) return null;
        const routineExercises: RoutineExercise[] = w.exercises.map((ex) => ({
          id: createId('re'),
          exerciseId: ex.exerciseId,
          restSeconds: ex.restSeconds,
          notes: '',
          sets: ex.sets.map((st) => ({
            id: createId('rs'),
            setType: st.setType as SetType,
            targetWeight: st.weight,
            targetReps: st.reps,
            targetRepRange: st.targetRepRange || '8-12',
            targetDurationSeconds: st.durationSeconds,
          })),
        }));
        const routine: Routine = {
          id: createId('rt'),
          name: `${w.name}`,
          subtitle: `${routineExercises.length} exercises`,
          splitTag: 'Custom',
          exercises: routineExercises,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ routines: [routine, ...s.routines] }));
        void flushStorage();
        return routine;
      },

      addMeasurement: (entry) =>
        set((s) => ({
          measurements: [...s.measurements, { ...entry, id: createId('ms') }].sort(
            (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
          ),
        })),

      deleteMeasurement: (id) =>
        set((s) => ({
          measurements: s.measurements.filter((m) => m.id !== id),
        })),

      logCheckIn: (method, gateName) => {
        const entry: GymCheckIn = {
          id: createId('ci'),
          userId: get().user.id,
          timestamp: new Date().toISOString(),
          method,
          gateName,
          status: 'granted',
        };
        set((s) => ({ checkIns: [entry, ...s.checkIns] }));
        return entry;
      },

      updateWeeklyPlanDay: (dayIndex, patch) =>
        set((s) => ({
          weeklyPlan: s.weeklyPlan.map((d) =>
            d.dayIndex === dayIndex ? { ...d, ...patch } : d
          ),
        })),

      resetDemoData: () => {
        const seeded = initialSeed();
        set({
          ...seeded,
          isAuthenticated: true,
        });
        void flushStorage();
      },
    }),
    {
      name: STORAGE_KEYS.APP_STATE,
      storage: createJSONStorage(() => storageAdapter),
      partialize: (s) => ({
        isAuthenticated: s.settings.rememberMe ? s.isAuthenticated : false,
        user: s.user,
        settings: s.settings,
        routines: s.routines,
        completedWorkouts: s.completedWorkouts,
        activeWorkout: s.activeWorkout,
        lastFinishedWorkoutId: s.lastFinishedWorkoutId,
        measurements: s.measurements,
        checkIns: s.checkIns,
        weeklyPlan: s.weeklyPlan,
        customExercises: s.customExercises,
      }),
      merge: (persisted, current) => {
        const p = (persisted as Partial<AppState>) ?? {};
        return {
          ...current,
          ...p,
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
          restTimer: EMPTY_REST_TIMER,
          stopwatch: EMPTY_STOPWATCH,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
