import {
  ActiveWorkout,
  AppLanguage,
  CompletedWorkout,
  ExerciseDefinition,
  MuscleGroup,
  MuscleRecoveryInfo,
  PersonalRecord,
  Routine,
  SetType,
  WeightUnit,
  WorkoutExercise,
  WorkoutSet,
} from '@/types';
import { ALL_MUSCLES } from '@/theme/tokens';
import {
  displayWeightNum,
  formatDurationInput,
  formatShortDate,
  formatVolume,
  formatWeightCompact,
  getDayKey,
} from './formatters';

export type ExerciseMetric = 'heaviest_weight' | 'est_1rm' | 'most_reps' | 'session_volume';
export type ChartTimeframe = '3M' | '6M' | 'Year' | 'All';
export type ActivityTimeframe = 'Week' | 'Month' | '3 Months' | '6 Months';
export type WeeklyBarMetric = 'duration' | 'volume' | 'reps';
export type RecoveryBand = 'fatigued' | 'recovering' | 'fresh';

export interface SeriesPoint {
  xLabel: string;
  value: number;
  dateIso: string;
  detailLabel: string;
}

/**
 * Single source of truth for recovery color/band thresholds across
 * computeMuscleRecovery, MuscleBodyMap, and HomeScreen.
 */
export function getRecoveryBand(recoveryPct: number): RecoveryBand {
  if (recoveryPct < 55) return 'fatigued';
  if (recoveryPct < 80) return 'recovering';
  return 'fresh';
}

export function calcEpley1RM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export function calcWorkoutVolume(exercises: WorkoutExercise[]): number {
  let sum = 0;
  for (const ex of exercises) {
    for (const s of ex.sets) {
      if (!s.completed) continue;
      if (s.weight > 0 && s.reps > 0) {
        sum += s.weight * s.reps;
      }
    }
  }
  return Math.round(sum);
}

export function calcCompletedSetsCount(exercises: WorkoutExercise[]): number {
  let count = 0;
  for (const ex of exercises) {
    for (const s of ex.sets) {
      if (s.completed) count += 1;
    }
  }
  return count;
}

export function calcWorkoutReps(exercises: WorkoutExercise[]): number {
  let reps = 0;
  for (const ex of exercises) {
    for (const s of ex.sets) {
      if (s.completed && s.reps > 0) reps += s.reps;
    }
  }
  return reps;
}

/**
 * Returns the exact prior set from the most recent completed workout containing
 * exerciseId. Matches warmup sets by warmup index and working sets by working
 * index, returning null when the current set index did not exist previously.
 */
export function getPreviousSetLookup(
  exerciseId: string,
  setType: SetType,
  typeIndex: number,
  sortedWorkouts: CompletedWorkout[],
  unit: WeightUnit,
  exerciseDef?: ExerciseDefinition
): { weight: number; reps: number; durationSeconds?: number; formatted: string } | null {
  for (const w of sortedWorkouts) {
    const match = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const completedSets = match.sets.filter((s) => s.completed);
    const matchingPool =
      setType === 'W'
        ? completedSets.filter((s) => s.setType === 'W')
        : completedSets.filter((s) => s.setType !== 'W');
    const target = matchingPool[typeIndex];
    if (!target) return null;

    if (exerciseDef?.trackingType === 'duration') {
      const dur = target.durationSeconds ?? 0;
      if (dur <= 0) return null;
      return {
        weight: 0,
        reps: 0,
        durationSeconds: dur,
        formatted: formatDurationInput(dur),
      };
    }

    if (exerciseDef?.trackingType === 'bodyweight_reps') {
      return {
        weight: 0,
        reps: target.reps,
        formatted: `${target.reps} reps`,
      };
    }

    if (exerciseDef?.trackingType === 'weighted_bodyweight') {
      const prefix = target.weight > 0 ? `+${formatWeightCompact(target.weight, unit)}` : 'BW';
      return {
        weight: target.weight,
        reps: target.reps,
        formatted: `${prefix} × ${target.reps}`,
      };
    }

    const formatted =
      target.weight > 0
        ? `${formatWeightCompact(target.weight, unit)} × ${target.reps}`
        : `${target.reps} reps`;
    return { weight: target.weight, reps: target.reps, formatted };
  }
  return null;
}

export function computeExercisePRs(
  exerciseId: string,
  completedWorkouts: CompletedWorkout[],
  unit: WeightUnit,
  isBodyweight = false,
  yearFilter?: number,
  isDuration = false
): PersonalRecord[] {
  let bestWeight = 0;
  let bestWeightDate = '';
  let best1RM = 0;
  let best1RMDate = '';
  let bestReps = 0;
  let bestRepsDate = '';
  let bestVolume = 0;
  let bestVolumeDate = '';
  let bestDuration = 0;
  let bestDurationDate = '';

  for (const w of completedWorkouts) {
    if (yearFilter !== undefined && new Date(w.completedAt).getFullYear() !== yearFilter) {
      continue;
    }
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    let sessionVol = 0;
    for (const s of ex.sets) {
      if (!s.completed || s.setType === 'W') continue;
      if (isDuration) {
        const dur = s.durationSeconds ?? 0;
        if (dur > bestDuration) {
          bestDuration = dur;
          bestDurationDate = w.completedAt;
        }
        continue;
      }
      if (s.weight > bestWeight) {
        bestWeight = s.weight;
        bestWeightDate = w.completedAt;
      }
      const e1rm = calcEpley1RM(s.weight, s.reps);
      if (e1rm > best1RM) {
        best1RM = e1rm;
        best1RMDate = w.completedAt;
      }
      if (s.reps > bestReps) {
        bestReps = s.reps;
        bestRepsDate = w.completedAt;
      }
      if (s.weight > 0 && s.reps > 0) {
        sessionVol += s.weight * s.reps;
      }
    }
    if (sessionVol > bestVolume) {
      bestVolume = sessionVol;
      bestVolumeDate = w.completedAt;
    }
  }

  if (isDuration) {
    if (bestDuration <= 0) return [];
    return [
      {
        label: 'Longest Hold',
        type: 'longest_duration',
        value: bestDuration,
        displayValue: formatDurationInput(bestDuration),
        dateIso: bestDurationDate,
      },
    ];
  }

  const prs: PersonalRecord[] = [];
  if (!isBodyweight && bestWeight > 0) {
    prs.push({
      label: 'Heaviest Weight',
      type: 'heaviest_weight',
      value: bestWeight,
      displayValue: formatWeightCompact(bestWeight, unit),
      dateIso: bestWeightDate,
    });
  }
  if (!isBodyweight && best1RM > 0) {
    prs.push({
      label: 'Best Est. 1RM',
      type: 'est_1rm',
      value: best1RM,
      displayValue: formatWeightCompact(best1RM, unit),
      dateIso: best1RMDate,
    });
  }
  if (bestReps > 0) {
    prs.push({
      label: 'Most Reps (Set)',
      type: 'most_reps',
      value: bestReps,
      displayValue: `${bestReps} reps`,
      dateIso: bestRepsDate,
    });
  }
  if (!isBodyweight && bestVolume > 0) {
    prs.push({
      label: 'Best Session Volume',
      type: 'session_volume',
      value: bestVolume,
      displayValue: formatVolume(bestVolume, unit),
      dateIso: bestVolumeDate,
    });
  }
  return prs;
}

/**
 * Checks whether a working set beats prior history AND earlier completed sets
 * in the same session. Returns false for a brand-new exercise with zero history.
 */
export function isSetLivePR(
  exerciseId: string,
  weight: number,
  reps: number,
  completedWorkouts: CompletedWorkout[],
  sameSessionPriorSets: WorkoutSet[] = [],
  durationSeconds?: number
): boolean {
  let priorBestWeight = 0;
  let priorBest1RM = 0;
  let priorBestReps = 0;
  let priorBestDuration = 0;
  let foundAny = false;

  const inspect = (s: WorkoutSet) => {
    if (!s.completed || s.setType === 'W') return;
    foundAny = true;
    if (s.weight > priorBestWeight) priorBestWeight = s.weight;
    const e1 = calcEpley1RM(s.weight, s.reps);
    if (e1 > priorBest1RM) priorBest1RM = e1;
    if (s.reps > priorBestReps) priorBestReps = s.reps;
    if ((s.durationSeconds ?? 0) > priorBestDuration) {
      priorBestDuration = s.durationSeconds ?? 0;
    }
  };

  for (const w of completedWorkouts) {
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    ex.sets.forEach(inspect);
  }

  // Brand-new exercise with zero history -> do not spam PR badges on every set
  if (!foundAny) return false;

  // Include earlier sets completed in the same session to avoid duplicate PRs
  sameSessionPriorSets.forEach(inspect);

  if (durationSeconds && durationSeconds > 0) {
    return durationSeconds > priorBestDuration;
  }
  if (reps <= 0) return false;
  if (weight > 0 && weight > priorBestWeight) return true;
  if (weight > 0 && calcEpley1RM(weight, reps) > priorBest1RM + 0.25) return true;
  if (weight === 0 && reps > priorBestReps) return true;
  return false;
}

export function recomputeExerciseSetPRs(
  exerciseId: string,
  sets: WorkoutSet[],
  priorWorkouts: CompletedWorkout[],
  enabled: boolean
): WorkoutSet[] {
  const seenCompleted: WorkoutSet[] = [];
  return sets.map((st) => {
    if (!st.completed || st.setType === 'W' || !enabled) {
      return { ...st, isPR: false };
    }
    const pr = isSetLivePR(
      exerciseId,
      st.weight,
      st.reps,
      priorWorkouts,
      seenCompleted,
      st.durationSeconds
    );
    seenCompleted.push(st);
    return { ...st, isPR: pr };
  });
}

export function computeWorkoutNewPRCount(
  exercises: WorkoutExercise[],
  priorWorkouts: CompletedWorkout[]
): number {
  let count = 0;
  for (const ex of exercises) {
    const seen: WorkoutSet[] = [];
    let hitForExercise = false;
    for (const s of ex.sets) {
      if (!s.completed || s.setType === 'W') continue;
      if (
        isSetLivePR(ex.exerciseId, s.weight, s.reps, priorWorkouts, seen, s.durationSeconds)
      ) {
        hitForExercise = true;
      }
      seen.push(s);
    }
    if (hitForExercise) count += 1;
  }
  return count;
}

/**
 * 96-hour exponential decay muscle recovery model.
 * Uses getRecoveryBand() so status, heatmap, and detail cards always agree.
 */
export function computeMuscleRecovery(
  completedWorkouts: CompletedWorkout[],
  exerciseMap: Record<string, ExerciseDefinition>,
  nowMs = Date.now()
): Record<MuscleGroup, MuscleRecoveryInfo> {
  const WINDOW_HOURS = 96;
  const HALF_LIFE_HOURS = 34;

  const rawFatigue: Record<MuscleGroup, number> = {} as Record<MuscleGroup, number>;
  const lastTrained: Partial<Record<MuscleGroup, string>> = {};

  for (const m of ALL_MUSCLES) rawFatigue[m] = 0;

  for (const w of completedWorkouts) {
    const tMs = new Date(w.completedAt).getTime();
    const hoursAgo = (nowMs - tMs) / 3600000;
    if (hoursAgo < 0 || hoursAgo > WINDOW_HOURS) continue;
    const decay = Math.pow(0.5, hoursAgo / HALF_LIFE_HOURS);

    for (const ex of w.exercises) {
      const def = exerciseMap[ex.exerciseId];
      if (!def) continue;
      let effectiveSets = 0;
      for (const s of ex.sets) {
        if (!s.completed) continue;
        effectiveSets += s.setType === 'W' ? 0.35 : 1.0;
      }
      if (effectiveSets <= 0) continue;

      for (const pm of def.primaryMuscles) {
        rawFatigue[pm] += effectiveSets * 13 * decay;
        if (!lastTrained[pm] || new Date(w.completedAt) > new Date(lastTrained[pm]!)) {
          lastTrained[pm] = w.completedAt;
        }
      }
      for (const sm of def.secondaryMuscles) {
        rawFatigue[sm] += effectiveSets * 6.5 * decay;
        if (!lastTrained[sm] || new Date(w.completedAt) > new Date(lastTrained[sm]!)) {
          lastTrained[sm] = w.completedAt;
        }
      }
    }
  }

  const result = {} as Record<MuscleGroup, MuscleRecoveryInfo>;
  for (const m of ALL_MUSCLES) {
    const fatiguePct = Math.min(92, Math.max(0, Math.round(rawFatigue[m] * 10) / 10));
    const recoveryPct = Math.round((100 - fatiguePct) * 10) / 10;
    const daysToFull =
      fatiguePct <= 5 ? 0 : Math.round(((fatiguePct / 100) * 3.8 + 0.3) * 10) / 10;
    const status = getRecoveryBand(recoveryPct);
    result[m] = {
      muscle: m,
      recoveryPct,
      fatiguePct,
      daysToFull,
      status,
      lastTrainedIso: lastTrained[m],
    };
  }
  return result;
}

export function computeExerciseSeries(
  exerciseId: string,
  completedWorkouts: CompletedWorkout[],
  metric: ExerciseMetric,
  timeframe: ChartTimeframe,
  unit: WeightUnit,
  language: AppLanguage = 'en',
  isDuration = false
): SeriesPoint[] {
  const now = Date.now();
  const maxDays =
    timeframe === '3M' ? 92 : timeframe === '6M' ? 185 : timeframe === 'Year' ? 366 : 9999;

  const sorted = [...completedWorkouts]
    .filter((w) => (now - new Date(w.completedAt).getTime()) / 86400000 <= maxDays)
    .sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());

  const points: SeriesPoint[] = [];
  for (const w of sorted) {
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    const sets = ex.sets.filter((s) => s.completed && s.setType !== 'W');
    if (sets.length === 0) continue;

    let value = 0;
    let detailLabel = '';
    if (isDuration) {
      value = Math.max(...sets.map((s) => s.durationSeconds ?? 0));
      detailLabel = formatDurationInput(value);
    } else if (metric === 'heaviest_weight') {
      const maxKg = Math.max(...sets.map((s) => s.weight));
      value = displayWeightNum(maxKg, unit);
      detailLabel = `${value} ${unit}`;
    } else if (metric === 'est_1rm') {
      const max1RM = Math.max(...sets.map((s) => calcEpley1RM(s.weight, s.reps)));
      value = Math.round(displayWeightNum(max1RM, unit) * 10) / 10;
      detailLabel = `${value} ${unit}`;
    } else if (metric === 'most_reps') {
      value = Math.max(...sets.map((s) => s.reps));
      detailLabel = `${value} reps`;
    } else {
      const volKg = sets.reduce((acc, s) => acc + s.weight * s.reps, 0);
      value = Math.round(displayWeightNum(volKg, unit));
      detailLabel = formatVolume(volKg, unit);
    }

    points.push({
      xLabel: formatShortDate(w.completedAt, language),
      value,
      dateIso: w.completedAt,
      detailLabel,
    });
  }
  return points;
}

export function computeWeeklyBars(
  completedWorkouts: CompletedWorkout[],
  metric: WeeklyBarMetric,
  unit: WeightUnit,
  weeks = 12,
  language: AppLanguage = 'en'
): { label: string; value: number; displayValue: string }[] {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = day === 0 ? 6 : day - 1;
  const currentMon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon);
  currentMon.setHours(0, 0, 0, 0);

  const buckets: { label: string; startMs: number; endMs: number; raw: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(currentMon.getTime() - i * 7 * 86400000);
    const end = new Date(start.getTime() + 7 * 86400000);
    buckets.push({
      label: formatShortDate(start.toISOString(), language),
      startMs: start.getTime(),
      endMs: end.getTime(),
      raw: 0,
    });
  }

  for (const w of completedWorkouts) {
    const t = new Date(w.completedAt).getTime();
    const bucket = buckets.find((b) => t >= b.startMs && t < b.endMs);
    if (!bucket) continue;
    if (metric === 'duration') bucket.raw += w.durationSeconds / 3600;
    else if (metric === 'volume') bucket.raw += w.totalVolumeKg;
    else bucket.raw += calcWorkoutReps(w.exercises);
  }

  return buckets.map((b) => {
    if (metric === 'duration') {
      const hrs = Math.round(b.raw * 10) / 10;
      const unitLbl = language === 'tr' ? 'sa' : 'hrs';
      return { label: b.label, value: hrs, displayValue: `${hrs} ${unitLbl}` };
    }
    if (metric === 'volume') {
      const val = Math.round(displayWeightNum(b.raw, unit));
      return { label: b.label, value: val, displayValue: formatVolume(b.raw, unit) };
    }
    const reps = Math.round(b.raw);
    const unitLbl = language === 'tr' ? 'tekrar' : 'reps';
    return { label: b.label, value: reps, displayValue: `${reps} ${unitLbl}` };
  });
}

export function computeActivitySeries(
  completedWorkouts: CompletedWorkout[],
  timeframe: ActivityTimeframe,
  language: AppLanguage = 'en'
): SeriesPoint[] {
  const now = Date.now();
  const days =
    timeframe === 'Week' ? 7 : timeframe === 'Month' ? 30 : timeframe === '3 Months' ? 90 : 180;
  const filtered = [...completedWorkouts]
    .filter((w) => (now - new Date(w.completedAt).getTime()) / 86400000 <= days)
    .sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());

  let cumulativeMin = 0;
  return filtered.map((w) => {
    cumulativeMin += Math.round(w.durationSeconds / 60);
    return {
      xLabel: formatShortDate(w.completedAt, language),
      value: cumulativeMin,
      dateIso: w.completedAt,
      detailLabel: `${Math.round((cumulativeMin / 60) * 10) / 10}h total`,
    };
  });
}

export function computeRolling7Days(
  completedWorkouts: CompletedWorkout[],
  letters: string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
): {
  days: { letter: string; key: string; completed: boolean }[];
  count: number;
} {
  const workoutKeys = new Set(completedWorkouts.map((w) => getDayKey(new Date(w.completedAt))));
  const now = new Date();
  const days: { letter: string; key: string; completed: boolean }[] = [];
  let count = 0;
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = getDayKey(dt);
    const completed = workoutKeys.has(key);
    if (completed) count += 1;
    days.push({ letter: letters[dt.getDay()], key, completed });
  }
  return { days, count };
}

function startOfWeekMs(date: Date): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Computes consecutive weeks with >= 1 workout scanning full history (no 12-week cap).
 */
export function computeWeeklyStreak(completedWorkouts: CompletedWorkout[]): number {
  if (completedWorkouts.length === 0) return 0;
  const activeWeeks = new Set(
    completedWorkouts.map((w) => startOfWeekMs(new Date(w.completedAt)))
  );
  const currentWeek = startOfWeekMs(new Date());
  const ONE_WEEK = 7 * 86400000;
  let cursor = activeWeeks.has(currentWeek) ? currentWeek : currentWeek - ONE_WEEK;
  let streak = 0;
  while (activeWeeks.has(cursor)) {
    streak += 1;
    cursor -= ONE_WEEK;
  }
  return streak;
}

export const computeStreakDays = computeWeeklyStreak;

export function getTrainedMusclesForExercises(
  exercises: WorkoutExercise[],
  exerciseMap: Record<string, ExerciseDefinition>,
  onlyCompleted = true
): { primary: MuscleGroup[]; secondary: MuscleGroup[] } {
  const primarySet = new Set<MuscleGroup>();
  const secondarySet = new Set<MuscleGroup>();

  for (const ex of exercises) {
    if (onlyCompleted && !ex.sets.some((s) => s.completed)) continue;
    const def = exerciseMap[ex.exerciseId];
    if (!def) continue;
    def.primaryMuscles.forEach((m) => primarySet.add(m));
    def.secondaryMuscles.forEach((m) => secondarySet.add(m));
  }

  for (const p of primarySet) secondarySet.delete(p);
  return {
    primary: Array.from(primarySet),
    secondary: Array.from(secondarySet),
  };
}

export function hasRoutineChanged(active: ActiveWorkout, routine: Routine): boolean {
  const completedExercises = active.exercises.filter((e) => e.sets.some((s) => s.completed));
  if (completedExercises.length !== routine.exercises.length) return true;
  for (let i = 0; i < completedExercises.length; i++) {
    const ae = completedExercises[i];
    const re = routine.exercises[i];
    if (ae.exerciseId !== re.exerciseId) return true;
    const doneSets = ae.sets.filter((s) => s.completed);
    if (doneSets.length !== re.sets.length) return true;
    for (let j = 0; j < doneSets.length; j++) {
      const ds = doneSets[j];
      const rs = re.sets[j];
      if (ds.setType !== rs.setType) return true;
      if (Math.abs((ds.weight || 0) - (rs.targetWeight || 0)) > 0.01) return true;
      if ((ds.reps || 0) !== (rs.targetReps || 0)) return true;
      if ((ds.durationSeconds || 0) !== (rs.targetDurationSeconds || 0)) return true;
    }
  }
  return false;
}
