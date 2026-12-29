export type MuscleGroup =
  | 'chest'
  | 'lats'
  | 'traps'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'quads'
  | 'glutes'
  | 'hamstrings'
  | 'calves';

export type AnimationRigId =
  | 'vertical_pull'
  | 'horizontal_press'
  | 'vertical_press'
  | 'squat_lunge'
  | 'hip_hinge'
  | 'horizontal_row'
  | 'bicep_curl'
  | 'tricep_extension'
  | 'lateral_raise'
  | 'leg_extension_curl'
  | 'calf_raise'
  | 'core_crunch';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight';

export type SetType = 'W' | 'N' | 'D' | 'F';

export type WeightUnit = 'kg' | 'lbs';
export type ThemeMode = 'system' | 'light' | 'dark';

export interface ExerciseDefinition {
  id: string;
  name: string;
  equipment: EquipmentType;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  animationRig?: AnimationRigId;
  exerciseDbId?: string;
  gifUrl?: string;
  instructions: string[];
  defaultRestSeconds: number;
  isBodyweight?: boolean;
}

export interface RoutineSetTemplate {
  id: string;
  setType: SetType;
  targetWeight: number;
  targetReps: number;
  targetRepRange: string;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes: string;
  sets: RoutineSetTemplate[];
}

export interface Routine {
  id: string;
  name: string;
  subtitle: string;
  splitTag: string;
  exercises: RoutineExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSet {
  id: string;
  setType: SetType;
  weight: number;
  reps: number;
  rpe?: number;
  completed: boolean;
  targetRepRange?: string;
  completedAt?: string;
  isPR?: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  restSeconds: number;
  notes: string;
  sets: WorkoutSet[];
}

export interface ActiveWorkout {
  id: string;
  name: string;
  routineId?: string;
  startedAt: string;
  exercises: WorkoutExercise[];
  notes: string;
}

export interface CompletedWorkout {
  id: string;
  userId: string;
  name: string;
  routineId?: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalVolumeKg: number;
  completedSetsCount: number;
  newPRCount: number;
  exercises: WorkoutExercise[];
  notes: string;
}

export interface PersonalRecord {
  label: string;
  type: 'heaviest_weight' | 'est_1rm' | 'most_reps' | 'session_volume';
  value: number;
  displayValue: string;
  dateIso: string;
}

export interface BodyMeasurement {
  id: string;
  dateIso: string;
  bodyWeightKg: number;
  bodyFatPct?: number;
  chestCm?: number;
  waistCm?: number;
  armsCm?: number;
}

export interface GymCheckIn {
  id: string;
  userId: string;
  timestamp: string;
  method: 'NFC' | 'QR';
  gateName: string;
  status: 'granted';
}

export interface WeeklyPlanDay {
  dayIndex: number; // 0 = Mon ... 6 = Sun
  shortDay: string;
  label: string;
  routineId?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  memberId: string;
  membershipTier: string;
  membershipExpiry: string;
  avatarInitials: string;
}

export interface AppSettings {
  themeMode: ThemeMode;
  weightUnit: WeightUnit;
  defaultRestSeconds: number;
  rememberMe: boolean;
}

export interface MuscleRecoveryInfo {
  muscle: MuscleGroup;
  recoveryPct: number;
  fatiguePct: number;
  daysToFull: number;
  status: 'fatigued' | 'recovering' | 'fresh';
  lastTrainedIso?: string;
}

export interface RestTimerState {
  active: boolean;
  endTimeMs: number | null;
  totalSeconds: number;
  exerciseName: string;
}
