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
  UserProfile,
  WeeklyPlanDay,
  WorkoutExercise,
  WorkoutSet,
} from '@/types';
import { EXERCISE_MAP } from '@/data/exercises';
import {
  createSeedCheckIns,
  createSeedMeasurements,
  createSeedRoutines,
  createSeedWorkouts,
  SEED_USER,
  SEED_WEEKLY_PLAN,
} from '@/data/seedData';
import { STORAGE_KEYS, storageAdapter } from '@/services/storageAdapter';
import {
  calcCompletedSetsCount,
  calcWorkoutVolume,
  computeWorkoutNewPRCount,
  isSetLivePR,
} from '@/utils/calculations';
import { createId } from '@/utils/formatters';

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
  measurements: BodyMeasurement[];
  checkIns: GymCheckIn[];
  weeklyPlan: WeeklyPlanDay[];
  customExercises: ExerciseDefinition[];

  setHasHydrated: (v: boolean) => void;
  addCustomExercise: (exercise: ExerciseDefinition) => void;
  login: (email?: string, rememberMe?: boolean) => void;
  signup: (name: string, email: string, memberCode?: string) => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;

  startWorkoutFromRoutine: (routineId: string) => void;
  startEmptyWorkout: (name?: string) => void;
  updateActiveWorkoutName: (name: string) => void;
  addExerciseToActive: (exerciseId: string) => void;
  replaceExerciseInActive: (workoutExerciseId: string, newExerciseId: string) => void;
  removeExerciseFromActive: (workoutExerciseId: string) => void;
  addSetToActive: (workoutExerciseId: string) => void;
  updateSetInActive: (
    workoutExerciseId: string,
    setId: string,
    patch: Partial<Pick<WorkoutSet, 'weight' | 'reps' | 'rpe' | 'setType'>>
  ) => void;
  toggleSetComplete: (workoutExerciseId: string, setId: string) => { completed: boolean; isPR: boolean };
  deleteSetFromActive: (workoutExerciseId: string, setId: string) => void;
  setExerciseRestInActive: (workoutExerciseId: string, restSeconds: number) => void;
  setExerciseNoteInActive: (workoutExerciseId: string, notes: string) => void;

  startRestTimer: (seconds: number, exerciseName: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;

  finishActiveWorkout: () => string | null;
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
  defaultRestSeconds: 120,
  rememberMe: true,
};

const EMPTY_REST_TIMER: RestTimerState = {
  active: false,
  endTimeMs: null,
  totalSeconds: 90,
  exerciseName: '',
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
    measurements: createSeedMeasurements(),
    checkIns: createSeedCheckIns(),
    weeklyPlan: SEED_WEEKLY_PLAN,
    customExercises: [] as ExerciseDefinition[],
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
          if (EXERCISE_MAP[exercise.id] || s.customExercises.some((e) => e.id === exercise.id)) {
            return {};
          }
          return { customExercises: [exercise, ...s.customExercises] };
        }),

      login: (email, rememberMe) =>
        set((s) => ({
          isAuthenticated: true,
          user: email ? { ...s.user, email } : s.user,
          settings:
            rememberMe !== undefined ? { ...s.settings, rememberMe } : s.settings,
        })),

      signup: (name, email, memberCode) =>
        set((s) => {
          const cleanName = name.trim() || s.user.name;
          const initials = cleanName
            .split(/\s+/)
            .map((p) => p[0]?.toUpperCase() ?? '')
            .join('')
            .slice(0, 2) || 'NX';
          const handle = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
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
        }),

      logout: () => set({ isAuthenticated: false }),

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
        const routine = get().routines.find((r) => r.id === routineId);
        if (!routine) return;
        const exercises: WorkoutExercise[] = routine.exercises.map((re) => ({
          id: createId('we'),
          exerciseId: re.exerciseId,
          restSeconds: re.restSeconds,
          notes: re.notes,
          sets: re.sets.map((st) => ({
            id: createId('ws'),
            setType: st.setType,
            weight: st.targetWeight,
            reps: st.targetReps,
            completed: false,
            targetRepRange: st.targetRepRange,
          })),
        }));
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
        const def =
          EXERCISE_MAP[exerciseId] ??
          get().customExercises.find((e) => e.id === exerciseId);
        if (!def) return;
        const restSeconds = def.defaultRestSeconds || get().settings.defaultRestSeconds;
        const lastWorkout = [...get().completedWorkouts]
          .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
          .find((w) => w.exercises.some((e) => e.exerciseId === exerciseId));
        const prevSets = lastWorkout?.exercises
          .find((e) => e.exerciseId === exerciseId)
          ?.sets.filter((st) => st.completed);

        const defaultSets: WorkoutSet[] =
          prevSets && prevSets.length > 0
            ? prevSets.slice(0, 3).map((ps) => ({
                id: createId('ws'),
                setType: ps.setType,
                weight: ps.weight,
                reps: ps.reps,
                completed: false,
                targetRepRange: ps.targetRepRange || '8-12',
              }))
            : [
                {
                  id: createId('ws'),
                  setType: 'N',
                  weight: def.isBodyweight ? 0 : 20,
                  reps: 10,
                  completed: false,
                  targetRepRange: '8-12',
                },
                {
                  id: createId('ws'),
                  setType: 'N',
                  weight: def.isBodyweight ? 0 : 20,
                  reps: 10,
                  completed: false,
                  targetRepRange: '8-12',
                },
                {
                  id: createId('ws'),
                  setType: 'N',
                  weight: def.isBodyweight ? 0 : 20,
                  reps: 10,
                  completed: false,
                  targetRepRange: '8-12',
                },
              ];

        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: [
                ...s.activeWorkout.exercises,
                {
                  id: createId('we'),
                  exerciseId,
                  restSeconds,
                  notes: '',
                  sets: defaultSets,
                },
              ],
            },
          };
        });
      },

      replaceExerciseInActive: (workoutExerciseId, newExerciseId) =>
        set((s) => {
          if (!s.activeWorkout) return {};
          const def =
            EXERCISE_MAP[newExerciseId] ??
            s.customExercises.find((e) => e.id === newExerciseId);
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((ex) =>
                ex.id === workoutExerciseId
                  ? {
                      ...ex,
                      exerciseId: newExerciseId,
                      restSeconds: def?.defaultRestSeconds ?? ex.restSeconds,
                      sets: ex.sets.map((st) => ({ ...st, completed: false, isPR: false })),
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
              exercises: s.activeWorkout.exercises.filter((ex) => ex.id !== workoutExerciseId),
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
                  weight: last?.weight ?? 0,
                  reps: last?.reps ?? 10,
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
              exercises: s.activeWorkout.exercises.map((ex) =>
                ex.id !== workoutExerciseId
                  ? ex
                  : {
                      ...ex,
                      sets: ex.sets.map((st) =>
                        st.id === setId ? { ...st, ...patch } : st
                      ),
                    }
              ),
            },
          };
        }),

      toggleSetComplete: (workoutExerciseId, setId) => {
        const state = get();
        if (!state.activeWorkout) return { completed: false, isPR: false };
        const ex = state.activeWorkout.exercises.find((e) => e.id === workoutExerciseId);
        const target = ex?.sets.find((st) => st.id === setId);
        if (!ex || !target) return { completed: false, isPR: false };

        const nextCompleted = !target.completed;
        const isPR =
          nextCompleted &&
          target.setType !== 'W' &&
          isSetLivePR(ex.exerciseId, target.weight, target.reps, state.completedWorkouts);

        const def = EXERCISE_MAP[ex.exerciseId];
        set((s) => {
          if (!s.activeWorkout) return {};
          return {
            activeWorkout: {
              ...s.activeWorkout,
              exercises: s.activeWorkout.exercises.map((item) =>
                item.id !== workoutExerciseId
                  ? item
                  : {
                      ...item,
                      sets: item.sets.map((st) =>
                        st.id === setId
                          ? {
                              ...st,
                              completed: nextCompleted,
                              isPR,
                              completedAt: nextCompleted ? new Date().toISOString() : undefined,
                            }
                          : st
                      ),
                    }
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
              exercises: s.activeWorkout.exercises.map((ex) =>
                ex.id !== workoutExerciseId
                  ? ex
                  : { ...ex, sets: ex.sets.filter((st) => st.id !== setId) }
              ),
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
              totalSeconds: Math.max(s.restTimer.totalSeconds, Math.ceil((nextEnd - Date.now()) / 1000)),
            },
          };
        }),

      stopRestTimer: () => set({ restTimer: EMPTY_REST_TIMER }),

      finishActiveWorkout: () => {
        const s = get();
        if (!s.activeWorkout) return null;
        const now = Date.now();
        const startedMs = new Date(s.activeWorkout.startedAt).getTime();
        const durationSeconds = Math.max(60, Math.round((now - startedMs) / 1000));
        const newPRCount = computeWorkoutNewPRCount(
          s.activeWorkout.exercises,
          s.completedWorkouts
        );
        const completed: CompletedWorkout = {
          id: createId('wk'),
          userId: s.user.id,
          name: s.activeWorkout.name.trim() || 'Workout',
          routineId: s.activeWorkout.routineId,
          startedAt: s.activeWorkout.startedAt,
          completedAt: new Date(now).toISOString(),
          durationSeconds,
          totalVolumeKg: calcWorkoutVolume(s.activeWorkout.exercises),
          completedSetsCount: calcCompletedSetsCount(s.activeWorkout.exercises),
          newPRCount,
          exercises: s.activeWorkout.exercises,
          notes: s.activeWorkout.notes,
        };
        set({
          completedWorkouts: [...s.completedWorkouts, completed],
          activeWorkout: null,
          lastFinishedWorkoutId: completed.id,
          restTimer: EMPTY_REST_TIMER,
        });
        return completed.id;
      },

      discardActiveWorkout: () =>
        set({ activeWorkout: null, restTimer: EMPTY_REST_TIMER }),

      saveRoutine: (routine) =>
        set((s) => {
          const exists = s.routines.some((r) => r.id === routine.id);
          const stamped = { ...routine, updatedAt: new Date().toISOString() };
          return {
            routines: exists
              ? s.routines.map((r) => (r.id === routine.id ? stamped : r))
              : [stamped, ...s.routines],
          };
        }),

      deleteRoutine: (routineId) =>
        set((s) => ({
          routines: s.routines.filter((r) => r.id !== routineId),
        })),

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
          notes: ex.notes,
          sets: ex.sets.map((st) => ({
            id: createId('rs'),
            setType: st.setType as SetType,
            targetWeight: st.weight,
            targetReps: st.reps,
            targetRepRange: st.targetRepRange || '8-12',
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
      },
    }),
    {
      name: STORAGE_KEYS.APP_STATE,
      storage: createJSONStorage(() => storageAdapter),
      partialize: (s) => ({
        isAuthenticated: s.isAuthenticated,
        user: s.user,
        settings: s.settings,
        routines: s.routines,
        completedWorkouts: s.completedWorkouts,
        activeWorkout: s.activeWorkout,
        lastFinishedWorkoutId: s.lastFinishedWorkoutId,
        restTimer: s.restTimer,
        measurements: s.measurements,
        checkIns: s.checkIns,
        weeklyPlan: s.weeklyPlan,
        customExercises: s.customExercises,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
