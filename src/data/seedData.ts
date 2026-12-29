import {
  BodyMeasurement,
  CompletedWorkout,
  GymCheckIn,
  Routine,
  UserProfile,
  WeeklyPlanDay,
  WorkoutExercise,
} from '@/types';
import { calcCompletedSetsCount, calcWorkoutVolume } from '@/utils/calculations';

const DEMO_USER_ID = 'user_alex_01';

export const SEED_USER: UserProfile = {
  id: DEMO_USER_ID,
  name: 'Alex Chen',
  username: 'alex_chen',
  email: 'alex.chen@nexusgym.io',
  memberId: 'NX-2026-0482',
  membershipTier: 'Nexusgym Black',
  membershipExpiry: 'Dec 2027',
  avatarInitials: 'AC',
};

function daysAgoIso(daysAgo: number, hour = 18, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function hoursAgoIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600000).toISOString();
}

function makeSet(
  id: string,
  setType: 'W' | 'N' | 'D' | 'F',
  weight: number,
  reps: number,
  targetRepRange?: string,
  rpe?: number
) {
  return {
    id,
    setType,
    weight,
    reps,
    rpe,
    completed: true,
    targetRepRange,
  };
}

function buildWorkout(
  id: string,
  name: string,
  routineId: string | undefined,
  completedIso: string,
  durationSeconds: number,
  exercises: WorkoutExercise[],
  notes: string,
  newPRCount = 0
): CompletedWorkout {
  const endMs = new Date(completedIso).getTime();
  return {
    id,
    userId: DEMO_USER_ID,
    name,
    routineId,
    startedAt: new Date(endMs - durationSeconds * 1000).toISOString(),
    completedAt: completedIso,
    durationSeconds,
    totalVolumeKg: calcWorkoutVolume(exercises),
    completedSetsCount: calcCompletedSetsCount(exercises),
    newPRCount,
    exercises,
    notes,
  };
}

export function createSeedRoutines(): Routine[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'rt_push',
      name: 'Push Day (Hypertrophy)',
      subtitle: 'Chest, Shoulders & Triceps',
      splitTag: 'Push',
      createdAt: daysAgoIso(45),
      updatedAt: now,
      exercises: [
        {
          id: 'rpe_1',
          exerciseId: 'bench_press',
          restSeconds: 150,
          notes: 'Focus on paused reps at mid-chest.',
          sets: [
            { id: 'rs_1', setType: 'W', targetWeight: 40, targetReps: 8, targetRepRange: '6-8' },
            { id: 'rs_2', setType: 'N', targetWeight: 72.5, targetReps: 8, targetRepRange: '6-8' },
            { id: 'rs_3', setType: 'N', targetWeight: 72.5, targetReps: 8, targetRepRange: '6-8' },
            { id: 'rs_4', setType: 'F', targetWeight: 70, targetReps: 9, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rpe_2',
          exerciseId: 'incline_db_press',
          restSeconds: 120,
          notes: '30 degree bench angle.',
          sets: [
            { id: 'rs_5', setType: 'N', targetWeight: 28, targetReps: 10, targetRepRange: '8-12' },
            { id: 'rs_6', setType: 'N', targetWeight: 28, targetReps: 10, targetRepRange: '8-12' },
            { id: 'rs_7', setType: 'N', targetWeight: 26, targetReps: 12, targetRepRange: '10-12' },
          ],
        },
        {
          id: 'rpe_3',
          exerciseId: 'overhead_press',
          restSeconds: 120,
          notes: 'Brace glutes tight.',
          sets: [
            { id: 'rs_8', setType: 'W', targetWeight: 30, targetReps: 8, targetRepRange: '8-10' },
            { id: 'rs_9', setType: 'N', targetWeight: 45, targetReps: 8, targetRepRange: '8-10' },
            { id: 'rs_10', setType: 'N', targetWeight: 45, targetReps: 8, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rpe_4',
          exerciseId: 'lateral_raise',
          restSeconds: 60,
          notes: 'Controlled 2s eccentric.',
          sets: [
            { id: 'rs_11', setType: 'N', targetWeight: 10, targetReps: 14, targetRepRange: '12-15' },
            { id: 'rs_12', setType: 'N', targetWeight: 10, targetReps: 14, targetRepRange: '12-15' },
            { id: 'rs_13', setType: 'D', targetWeight: 8, targetReps: 16, targetRepRange: '15-20' },
          ],
        },
        {
          id: 'rpe_5',
          exerciseId: 'tricep_pushdown',
          restSeconds: 75,
          notes: 'Spread rope at bottom.',
          sets: [
            { id: 'rs_14', setType: 'N', targetWeight: 25, targetReps: 12, targetRepRange: '10-12' },
            { id: 'rs_15', setType: 'N', targetWeight: 25, targetReps: 12, targetRepRange: '10-12' },
            { id: 'rs_16', setType: 'F', targetWeight: 22.5, targetReps: 14, targetRepRange: '12-15' },
          ],
        },
      ],
    },
    {
      id: 'rt_pull',
      name: 'Pull Day (Back & Biceps)',
      subtitle: 'Lats, Traps, Rear Delts & Arms',
      splitTag: 'Pull',
      createdAt: daysAgoIso(45),
      updatedAt: now,
      exercises: [
        {
          id: 'rpl_1',
          exerciseId: 'chin_up',
          restSeconds: 150,
          notes: 'Full dead hang each rep.',
          sets: [
            { id: 'rs_21', setType: 'N', targetWeight: 0, targetReps: 12, targetRepRange: '10-12' },
            { id: 'rs_22', setType: 'N', targetWeight: 0, targetReps: 10, targetRepRange: '8-12' },
            { id: 'rs_23', setType: 'F', targetWeight: 0, targetReps: 9, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rpl_2',
          exerciseId: 'seated_cable_row',
          restSeconds: 120,
          notes: 'Pause at lower ribs.',
          sets: [
            { id: 'rs_24', setType: 'W', targetWeight: 45, targetReps: 10, targetRepRange: '10-12' },
            { id: 'rs_25', setType: 'N', targetWeight: 65, targetReps: 10, targetRepRange: '8-12' },
            { id: 'rs_26', setType: 'N', targetWeight: 65, targetReps: 10, targetRepRange: '8-12' },
          ],
        },
        {
          id: 'rpl_3',
          exerciseId: 'lat_pulldown',
          restSeconds: 90,
          notes: '',
          sets: [
            { id: 'rs_27', setType: 'N', targetWeight: 57.5, targetReps: 10, targetRepRange: '10-12' },
            { id: 'rs_28', setType: 'N', targetWeight: 57.5, targetReps: 10, targetRepRange: '10-12' },
            { id: 'rs_29', setType: 'N', targetWeight: 55, targetReps: 12, targetRepRange: '10-12' },
          ],
        },
        {
          id: 'rpl_4',
          exerciseId: 'barbell_curl',
          restSeconds: 75,
          notes: 'Keep elbows pinned.',
          sets: [
            { id: 'rs_30', setType: 'N', targetWeight: 32.5, targetReps: 10, targetRepRange: '8-10' },
            { id: 'rs_31', setType: 'N', targetWeight: 32.5, targetReps: 9, targetRepRange: '8-10' },
            { id: 'rs_32', setType: 'D', targetWeight: 25, targetReps: 12, targetRepRange: '10-12' },
          ],
        },
      ],
    },
    {
      id: 'rt_legs',
      name: 'Leg Day',
      subtitle: 'Quads, Glutes, Hamstrings & Calves',
      splitTag: 'Legs',
      createdAt: daysAgoIso(45),
      updatedAt: now,
      exercises: [
        {
          id: 'rlg_1',
          exerciseId: 'back_squat',
          restSeconds: 180,
          notes: 'Below parallel depth.',
          sets: [
            { id: 'rs_41', setType: 'W', targetWeight: 60, targetReps: 6, targetRepRange: '6-8' },
            { id: 'rs_42', setType: 'N', targetWeight: 100, targetReps: 6, targetRepRange: '6-8' },
            { id: 'rs_43', setType: 'N', targetWeight: 100, targetReps: 6, targetRepRange: '6-8' },
            { id: 'rs_44', setType: 'N', targetWeight: 95, targetReps: 8, targetRepRange: '6-8' },
          ],
        },
        {
          id: 'rlg_2',
          exerciseId: 'bulgarian_split_squat',
          restSeconds: 150,
          notes: '30kg total pair progression.',
          sets: [
            { id: 'rs_45', setType: 'N', targetWeight: 28, targetReps: 8, targetRepRange: '8-10' },
            { id: 'rs_46', setType: 'N', targetWeight: 30, targetReps: 10, targetRepRange: '8-10' },
            { id: 'rs_47', setType: 'N', targetWeight: 30, targetReps: 10, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rlg_3',
          exerciseId: 'romanian_deadlift',
          restSeconds: 120,
          notes: 'Slow eccentric hamstring stretch.',
          sets: [
            { id: 'rs_48', setType: 'N', targetWeight: 85, targetReps: 10, targetRepRange: '8-10' },
            { id: 'rs_49', setType: 'N', targetWeight: 85, targetReps: 10, targetRepRange: '8-10' },
            { id: 'rs_50', setType: 'N', targetWeight: 85, targetReps: 9, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rlg_4',
          exerciseId: 'standing_calf_raise',
          restSeconds: 60,
          notes: 'Pause in bottom stretch.',
          sets: [
            { id: 'rs_51', setType: 'N', targetWeight: 60, targetReps: 15, targetRepRange: '12-15' },
            { id: 'rs_52', setType: 'N', targetWeight: 60, targetReps: 14, targetRepRange: '12-15' },
          ],
        },
      ],
    },
    {
      id: 'rt_upper',
      name: 'Upper Body',
      subtitle: 'Balanced Strength & Volume',
      splitTag: 'Upper',
      createdAt: daysAgoIso(40),
      updatedAt: now,
      exercises: [
        {
          id: 'rup_1',
          exerciseId: 'bench_press',
          restSeconds: 150,
          notes: '',
          sets: [
            { id: 'rs_61', setType: 'W', targetWeight: 40, targetReps: 8, targetRepRange: '6-8' },
            { id: 'rs_62', setType: 'N', targetWeight: 72.5, targetReps: 8, targetRepRange: '6-8' },
            { id: 'rs_63', setType: 'N', targetWeight: 72.5, targetReps: 7, targetRepRange: '6-8' },
          ],
        },
        {
          id: 'rup_2',
          exerciseId: 'chin_up',
          restSeconds: 120,
          notes: '',
          sets: [
            { id: 'rs_64', setType: 'N', targetWeight: 0, targetReps: 12, targetRepRange: '10-12' },
            { id: 'rs_65', setType: 'N', targetWeight: 0, targetReps: 10, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rup_3',
          exerciseId: 'seated_db_press',
          restSeconds: 120,
          notes: '',
          sets: [
            { id: 'rs_66', setType: 'N', targetWeight: 22, targetReps: 10, targetRepRange: '8-10' },
            { id: 'rs_67', setType: 'N', targetWeight: 22, targetReps: 9, targetRepRange: '8-10' },
          ],
        },
        {
          id: 'rup_4',
          exerciseId: 'face_pull',
          restSeconds: 60,
          notes: '',
          sets: [
            { id: 'rs_68', setType: 'N', targetWeight: 20, targetReps: 15, targetRepRange: '12-15' },
            { id: 'rs_69', setType: 'N', targetWeight: 20, targetReps: 15, targetRepRange: '12-15' },
          ],
        },
        {
          id: 'rup_5',
          exerciseId: 'hammer_curl',
          restSeconds: 75,
          notes: '',
          sets: [
            { id: 'rs_70', setType: 'N', targetWeight: 14, targetReps: 12, targetRepRange: '10-12' },
            { id: 'rs_71', setType: 'N', targetWeight: 14, targetReps: 11, targetRepRange: '10-12' },
          ],
        },
      ],
    },
  ];
}

export function createSeedWorkouts(): CompletedWorkout[] {
  const pushSession = (
    idx: number,
    iso: string,
    benchKg: number,
    ohpKg: number,
    dbKg: number,
    dur: number,
    prCount = 0
  ) =>
    buildWorkout(
      `wk_push_${idx}`,
      'Push Day (Hypertrophy)',
      'rt_push',
      iso,
      dur,
      [
        {
          id: `we_p${idx}_1`,
          exerciseId: 'bench_press',
          restSeconds: 150,
          notes: idx === 5 ? 'Feeling strong today! Increasing top sets next week.' : '',
          sets: [
            makeSet(`s_p${idx}_1a`, 'W', 40, 8, '6-8', 6),
            makeSet(`s_p${idx}_1b`, 'N', benchKg, 8, '6-8', 8),
            makeSet(`s_p${idx}_1c`, 'N', benchKg, idx >= 4 ? 8 : 7, '6-8', 8.5),
            makeSet(`s_p${idx}_1d`, 'F', benchKg - 5, 9, '8-10', 9.5),
          ],
        },
        {
          id: `we_p${idx}_2`,
          exerciseId: 'incline_db_press',
          restSeconds: 120,
          notes: '',
          sets: [
            makeSet(`s_p${idx}_2a`, 'N', dbKg, 10, '8-12', 8),
            makeSet(`s_p${idx}_2b`, 'N', dbKg, 10, '8-12', 8.5),
            makeSet(`s_p${idx}_2c`, 'N', dbKg - 2, 11, '10-12', 9),
          ],
        },
        {
          id: `we_p${idx}_3`,
          exerciseId: 'overhead_press',
          restSeconds: 120,
          notes: '',
          sets: [
            makeSet(`s_p${idx}_3a`, 'W', 30, 6, '8-10', 6),
            makeSet(`s_p${idx}_3b`, 'N', ohpKg, 8, '8-10', 8),
            makeSet(`s_p${idx}_3c`, 'N', ohpKg, 8, '8-10', 8.5),
          ],
        },
        {
          id: `we_p${idx}_4`,
          exerciseId: 'lateral_raise',
          restSeconds: 60,
          notes: '',
          sets: [
            makeSet(`s_p${idx}_4a`, 'N', 9 + Math.floor(idx / 3), 14, '12-15'),
            makeSet(`s_p${idx}_4b`, 'N', 9 + Math.floor(idx / 3), 13, '12-15'),
            makeSet(`s_p${idx}_4c`, 'D', 7 + Math.floor(idx / 3), 16, '15-20'),
          ],
        },
        {
          id: `we_p${idx}_5`,
          exerciseId: 'tricep_pushdown',
          restSeconds: 75,
          notes: '',
          sets: [
            makeSet(`s_p${idx}_5a`, 'N', 20 + idx, 12, '10-12'),
            makeSet(`s_p${idx}_5b`, 'N', 20 + idx, 12, '10-12'),
            makeSet(`s_p${idx}_5c`, 'F', 18 + idx, 14, '12-15'),
          ],
        },
      ],
      idx === 5 ? 'Crisp session, great chest pump.' : 'Consistent progressive overload.',
      prCount
    );

  const pullSession = (
    idx: number,
    iso: string,
    chinReps: number,
    rowKg: number,
    curlKg: number,
    dur: number,
    prCount = 0
  ) =>
    buildWorkout(
      `wk_pull_${idx}`,
      'Pull Day (Back & Biceps)',
      'rt_pull',
      iso,
      dur,
      [
        {
          id: `we_pl${idx}_1`,
          exerciseId: 'chin_up',
          restSeconds: 150,
          notes: '',
          sets: [
            makeSet(`s_pl${idx}_1a`, 'N', 0, chinReps, '10-12', 8),
            makeSet(`s_pl${idx}_1b`, 'N', 0, Math.max(5, chinReps - 1), '8-12', 8.5),
            makeSet(`s_pl${idx}_1c`, 'F', 0, Math.max(5, chinReps - 2), '8-10', 9.5),
          ],
        },
        {
          id: `we_pl${idx}_2`,
          exerciseId: 'seated_cable_row',
          restSeconds: 120,
          notes: '',
          sets: [
            makeSet(`s_pl${idx}_2a`, 'W', 40, 10, '10-12'),
            makeSet(`s_pl${idx}_2b`, 'N', rowKg, 10, '8-12', 8),
            makeSet(`s_pl${idx}_2c`, 'N', rowKg, 10, '8-12', 8.5),
          ],
        },
        {
          id: `we_pl${idx}_3`,
          exerciseId: 'lat_pulldown',
          restSeconds: 90,
          notes: '',
          sets: [
            makeSet(`s_pl${idx}_3a`, 'N', rowKg - 8, 10, '10-12'),
            makeSet(`s_pl${idx}_3b`, 'N', rowKg - 8, 10, '10-12'),
            makeSet(`s_pl${idx}_3c`, 'N', rowKg - 10, 12, '10-12'),
          ],
        },
        {
          id: `we_pl${idx}_4`,
          exerciseId: 'barbell_curl',
          restSeconds: 75,
          notes: '',
          sets: [
            makeSet(`s_pl${idx}_4a`, 'N', curlKg, 10, '8-10'),
            makeSet(`s_pl${idx}_4b`, 'N', curlKg, 9, '8-10'),
            makeSet(`s_pl${idx}_4c`, 'D', curlKg - 5, 12, '10-12'),
          ],
        },
      ],
      'Solid back contraction and clean chin-up progression.',
      prCount
    );

  const legSession = (
    idx: number,
    iso: string,
    squatKg: number,
    bssKg: number,
    rdlKg: number,
    dur: number,
    prCount = 0
  ) =>
    buildWorkout(
      `wk_leg_${idx}`,
      'Leg Day',
      'rt_legs',
      iso,
      dur,
      [
        {
          id: `we_lg${idx}_1`,
          exerciseId: 'back_squat',
          restSeconds: 180,
          notes: '',
          sets: [
            makeSet(`s_lg${idx}_1a`, 'W', 60, 6, '6-8'),
            makeSet(`s_lg${idx}_1b`, 'N', squatKg, 6, '6-8', 8),
            makeSet(`s_lg${idx}_1c`, 'N', squatKg, 6, '6-8', 8.5),
            makeSet(`s_lg${idx}_1d`, 'N', squatKg - 5, 8, '6-8', 9),
          ],
        },
        {
          id: `we_lg${idx}_2`,
          exerciseId: 'bulgarian_split_squat',
          restSeconds: 150,
          notes: '',
          sets: [
            makeSet(`s_lg${idx}_2a`, 'N', bssKg - 2, 8, '8-10'),
            makeSet(`s_lg${idx}_2b`, 'N', bssKg, 10, '8-10'),
            makeSet(`s_lg${idx}_2c`, 'N', bssKg, 10, '8-10'),
          ],
        },
        {
          id: `we_lg${idx}_3`,
          exerciseId: 'romanian_deadlift',
          restSeconds: 120,
          notes: '',
          sets: [
            makeSet(`s_lg${idx}_3a`, 'N', rdlKg, 10, '8-10'),
            makeSet(`s_lg${idx}_3b`, 'N', rdlKg, 10, '8-10'),
            makeSet(`s_lg${idx}_3c`, 'N', rdlKg, 9, '8-10'),
          ],
        },
        {
          id: `we_lg${idx}_4`,
          exerciseId: 'standing_calf_raise',
          restSeconds: 60,
          notes: '',
          sets: [
            makeSet(`s_lg${idx}_4a`, 'N', 55 + idx * 2.5, 15, '12-15'),
            makeSet(`s_lg${idx}_4b`, 'N', 55 + idx * 2.5, 14, '12-15'),
          ],
        },
      ],
      'Deep squats and heavy split squats.',
      prCount
    );

  const upperSession = (
    idx: number,
    iso: string,
    benchKg: number,
    chinReps: number,
    dur: number,
    prCount = 0
  ) =>
    buildWorkout(
      `wk_up_${idx}`,
      'Upper Body',
      'rt_upper',
      iso,
      dur,
      [
        {
          id: `we_u${idx}_1`,
          exerciseId: 'bench_press',
          restSeconds: 150,
          notes: '',
          sets: [
            makeSet(`s_u${idx}_1a`, 'W', 40, 8, '6-8'),
            makeSet(`s_u${idx}_1b`, 'N', benchKg, 8, '6-8'),
            makeSet(`s_u${idx}_1c`, 'N', benchKg, 7, '6-8'),
          ],
        },
        {
          id: `we_u${idx}_2`,
          exerciseId: 'chin_up',
          restSeconds: 120,
          notes: '',
          sets: [
            makeSet(`s_u${idx}_2a`, 'N', 0, chinReps, '10-12'),
            makeSet(`s_u${idx}_2b`, 'N', 0, chinReps - 1, '8-10'),
          ],
        },
        {
          id: `we_u${idx}_3`,
          exerciseId: 'seated_db_press',
          restSeconds: 120,
          notes: '',
          sets: [
            makeSet(`s_u${idx}_3a`, 'N', 20 + idx, 10, '8-10'),
            makeSet(`s_u${idx}_3b`, 'N', 20 + idx, 9, '8-10'),
          ],
        },
        {
          id: `we_u${idx}_4`,
          exerciseId: 'face_pull',
          restSeconds: 60,
          notes: '',
          sets: [
            makeSet(`s_u${idx}_4a`, 'N', 18 + idx, 15, '12-15'),
            makeSet(`s_u${idx}_4b`, 'N', 18 + idx, 15, '12-15'),
          ],
        },
        {
          id: `we_u${idx}_5`,
          exerciseId: 'hammer_curl',
          restSeconds: 75,
          notes: '',
          sets: [
            makeSet(`s_u${idx}_5a`, 'N', 12 + idx, 12, '10-12'),
            makeSet(`s_u${idx}_5b`, 'N', 12 + idx, 11, '10-12'),
          ],
        },
        {
          id: `we_u${idx}_6`,
          exerciseId: 'hanging_leg_raise',
          restSeconds: 60,
          notes: '',
          sets: [
            makeSet(`s_u${idx}_6a`, 'N', 0, 12, '10-15'),
            makeSet(`s_u${idx}_6b`, 'N', 0, 11, '10-15'),
          ],
        },
      ],
      'Balanced upper session with crisp tempos.',
      prCount
    );

  // 16 workouts spanning 6 weeks with recent sessions 18h and 46h ago for vivid recovery heatmap
  return [
    pushSession(1, daysAgoIso(40, 18, 10), 60, 35, 22, 3480, 0),
    pullSession(1, daysAgoIso(38, 18, 30), 6, 52.5, 25, 3240, 0),
    legSession(1, daysAgoIso(35, 17, 45), 85, 22, 70, 3960, 0),
    upperSession(1, daysAgoIso(32, 11, 20), 62.5, 7, 3600, 1),

    pushSession(2, daysAgoIso(28, 18, 0), 62.5, 37.5, 24, 3720, 1),
    pullSession(2, daysAgoIso(25, 18, 25), 8, 55, 27.5, 3420, 1),
    legSession(2, daysAgoIso(22, 17, 50), 90, 24, 75, 4140, 1),
    upperSession(2, daysAgoIso(19, 10, 45), 65, 9, 3780, 0),

    pushSession(3, daysAgoIso(16, 18, 15), 67.5, 40, 26, 3840, 1),
    pullSession(3, daysAgoIso(13, 18, 20), 10, 60, 30, 3540, 1),
    legSession(3, daysAgoIso(10, 17, 40), 95, 26, 80, 4260, 1),
    pushSession(4, daysAgoIso(7, 18, 5), 70, 42.5, 26, 4020, 1),

    pullSession(4, daysAgoIso(5, 18, 30), 11, 62.5, 30, 3660, 1),
    legSession(4, hoursAgoIso(76), 100, 30, 85, 4380, 2),
    pullSession(5, hoursAgoIso(44), 12, 65, 32.5, 3720, 2),
    pushSession(5, hoursAgoIso(16), 72.5, 45, 28, 4140, 1),
  ];
}

export function createSeedMeasurements(): BodyMeasurement[] {
  const weights = [77.6, 77.3, 77.0, 76.8, 76.4, 76.1, 75.9, 75.6, 75.4, 75.1];
  const fats = [15.4, 15.2, 15.1, 14.9, 14.7, 14.5, 14.3, 14.2, 14.0, 13.8];
  return weights.map((w, i) => ({
    id: `ms_${i + 1}`,
    dateIso: daysAgoIso((weights.length - 1 - i) * 4 + 1, 8, 0),
    bodyWeightKg: w,
    bodyFatPct: fats[i],
    chestCm: 101 + i * 0.15,
    waistCm: 81.5 - i * 0.25,
    armsCm: 36.8 + i * 0.1,
  }));
}

export function createSeedCheckIns(): GymCheckIn[] {
  const entries: { iso: string; method: 'NFC' | 'QR'; gateName: string }[] = [
    { iso: hoursAgoIso(17), method: 'NFC', gateName: 'Main Turnstile A' },
    { iso: hoursAgoIso(45), method: 'QR', gateName: 'Express Gate 2' },
    { iso: hoursAgoIso(77), method: 'NFC', gateName: 'Main Turnstile A' },
    { iso: daysAgoIso(5, 17, 18), method: 'NFC', gateName: 'Studio Turnstile' },
    { iso: daysAgoIso(7, 16, 52), method: 'QR', gateName: 'Main Turnstile B' },
    { iso: daysAgoIso(10, 16, 25), method: 'NFC', gateName: 'Main Turnstile A' },
    { iso: daysAgoIso(13, 17, 10), method: 'QR', gateName: 'Express Gate 2' },
    { iso: daysAgoIso(16, 17, 3), method: 'NFC', gateName: 'Main Turnstile A' },
    { iso: daysAgoIso(19, 9, 40), method: 'NFC', gateName: 'Studio Turnstile' },
    { iso: daysAgoIso(22, 16, 35), method: 'QR', gateName: 'Main Turnstile B' },
    { iso: daysAgoIso(25, 17, 14), method: 'NFC', gateName: 'Main Turnstile A' },
    { iso: daysAgoIso(28, 16, 55), method: 'NFC', gateName: 'Main Turnstile A' },
    { iso: daysAgoIso(32, 10, 15), method: 'QR', gateName: 'Express Gate 2' },
    { iso: daysAgoIso(35, 16, 40), method: 'NFC', gateName: 'Main Turnstile A' },
  ];
  return entries.map((e, i) => ({
    id: `ci_${i + 1}`,
    userId: DEMO_USER_ID,
    timestamp: e.iso,
    method: e.method,
    gateName: e.gateName,
    status: 'granted',
  }));
}

export const SEED_WEEKLY_PLAN: WeeklyPlanDay[] = [
  { dayIndex: 0, shortDay: 'Mon', label: 'Push', routineId: 'rt_push' },
  { dayIndex: 1, shortDay: 'Tue', label: 'Pull', routineId: 'rt_pull' },
  { dayIndex: 2, shortDay: 'Wed', label: 'Rest' },
  { dayIndex: 3, shortDay: 'Thu', label: 'Legs', routineId: 'rt_legs' },
  { dayIndex: 4, shortDay: 'Fri', label: 'Upper', routineId: 'rt_upper' },
  { dayIndex: 5, shortDay: 'Sat', label: 'Push', routineId: 'rt_push' },
  { dayIndex: 6, shortDay: 'Sun', label: 'Rest' },
];
