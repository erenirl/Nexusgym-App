import AsyncStorage from '@react-native-async-storage/async-storage';
import { EquipmentType, ExerciseDefinition, MuscleGroup } from '@/types';

const CACHE_KEY = '@nexusgym/exercisedb_cache_v1';
const API_BASE = 'https://oss.exercisedb.dev/api/v1/exercises/search';

export interface ExerciseDbMediaEntry {
  exerciseDbId: string;
  gifUrl: string;
  matchedName?: string;
}

interface RawExerciseDbItem {
  exerciseId?: string;
  name?: string;
  gifUrl?: string;
  targetMuscles?: string[];
  secondaryMuscles?: string[];
  bodyParts?: string[];
  equipments?: string[];
  instructions?: string[];
}

let memoryCache: Record<string, ExerciseDbMediaEntry> | null = null;
const inFlight = new Map<string, Promise<string | null>>();

async function loadCache(): Promise<Record<string, ExerciseDbMediaEntry>> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    memoryCache = raw ? (JSON.parse(raw) as Record<string, ExerciseDbMediaEntry>) : {};
  } catch {
    memoryCache = {};
  }
  return memoryCache;
}

async function saveCache(map: Record<string, ExerciseDbMediaEntry>): Promise<void> {
  memoryCache = map;
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function getCachedExerciseMedia(
  exerciseId: string
): Promise<ExerciseDbMediaEntry | null> {
  const cache = await loadCache();
  return cache[exerciseId] ?? null;
}

export async function setCachedExerciseMedia(
  exerciseId: string,
  entry: ExerciseDbMediaEntry
): Promise<void> {
  const cache = await loadCache();
  cache[exerciseId] = entry;
  await saveCache(cache);
}

function mapMuscle(raw: string): MuscleGroup | null {
  const s = raw.toLowerCase();
  if (s.includes('pector') || s.includes('chest')) return 'chest';
  if (s.includes('lat') || s.includes('upper back') || s.includes('spine') || s.includes('back')) return 'lats';
  if (s.includes('trap')) return 'traps';
  if (s.includes('delt') || s.includes('shoulder')) return 'shoulders';
  if (s.includes('bicep') || s.includes('brachial')) return 'biceps';
  if (s.includes('tricep')) return 'triceps';
  if (s.includes('forearm') || s.includes('wrist')) return 'forearms';
  if (s.includes('ab') || s.includes('oblique') || s.includes('core')) return 'abs';
  if (s.includes('quad')) return 'quads';
  if (s.includes('glute')) return 'glutes';
  if (s.includes('hamstring')) return 'hamstrings';
  if (s.includes('calv') || s.includes('soleus') || s.includes('gastro')) return 'calves';
  return null;
}

function mapEquipment(raw?: string[]): EquipmentType {
  const s = (raw?.[0] ?? '').toLowerCase();
  if (s.includes('barbell') || s.includes('ez')) return 'Barbell';
  if (s.includes('dumbbell') || s.includes('kettlebell')) return 'Dumbbell';
  if (s.includes('cable')) return 'Cable';
  if (s.includes('leverage') || s.includes('machine') || s.includes('sled') || s.includes('smith')) {
    return 'Machine';
  }
  return 'Bodyweight';
}

function cleanInstructions(raw?: string[]): string[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return ['Control the eccentric phase and maintain strict posture throughout every rep.'];
  }
  return raw
    .map((line) => line.replace(/^Step:\d+\s*/i, '').trim())
    .filter(Boolean)
    .slice(0, 5);
}

function toTitleCase(str: string): string {
  return str
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function normalizeItem(item: RawExerciseDbItem): ExerciseDefinition | null {
  if (!item.exerciseId || !item.name) return null;
  const primary = Array.from(
    new Set(
      (item.targetMuscles ?? [])
        .map(mapMuscle)
        .filter((x): x is MuscleGroup => Boolean(x))
    )
  );
  const secondary = Array.from(
    new Set(
      (item.secondaryMuscles ?? [])
        .map(mapMuscle)
        .filter((x): x is MuscleGroup => x !== null)
        .filter((x) => !primary.includes(x))
    )
  );
  const equipment = mapEquipment(item.equipments);
  const gifUrl = item.gifUrl || `https://static.exercisedb.dev/media/${item.exerciseId}.gif`;

  return {
    id: `edb_${item.exerciseId}`,
    exerciseDbId: item.exerciseId,
    name: toTitleCase(item.name),
    equipment,
    trackingType: equipment === 'Bodyweight' ? 'bodyweight_reps' : 'weight_reps',
    primaryMuscles: primary.length > 0 ? primary : ['chest'],
    secondaryMuscles: secondary,
    gifUrl,
    instructions: cleanInstructions(item.instructions),
    defaultRestSeconds: 90,
    isBodyweight: equipment === 'Bodyweight',
  };
}

/**
 * Resolves an exercise's GIF URL:
 * 1. Static pre-verified gifUrl on the exercise definition
 * 2. Local AsyncStorage cache (@nexusgym/exercisedb_cache_v1)
 * 3. Lazy single lookup against ExerciseDB V1 with in-flight deduplication
 */
export async function resolveExerciseGif(exercise: ExerciseDefinition): Promise<string | null> {
  if (exercise.gifUrl) return exercise.gifUrl;

  const cached = await getCachedExerciseMedia(exercise.id);
  if (cached?.gifUrl) return cached.gifUrl;

  const existing = inFlight.get(exercise.id);
  if (existing) return existing;

  const task = (async () => {
    try {
      const url = `${API_BASE}?search=${encodeURIComponent(exercise.name)}&limit=5`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return null;
      const json = (await res.json()) as { data?: RawExerciseDbItem[] };
      const first = json?.data?.[0];
      if (!first?.exerciseId) return null;
      const gifUrl = first.gifUrl || `https://static.exercisedb.dev/media/${first.exerciseId}.gif`;
      await setCachedExerciseMedia(exercise.id, {
        exerciseDbId: first.exerciseId,
        gifUrl,
        matchedName: first.name,
      });
      return gifUrl;
    } catch {
      return null;
    } finally {
      inFlight.delete(exercise.id);
    }
  })();

  inFlight.set(exercise.id, task);
  return task;
}

/**
 * Live search against the 1,500+ ExerciseDB V1 library.
 */
export async function searchExerciseDbOnline(
  query: string,
  limit = 15
): Promise<ExerciseDefinition[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];
  const url = `${API_BASE}?search=${encodeURIComponent(clean)}&limit=${limit}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`ExerciseDB returned HTTP ${res.status}`);
  }
  const json = (await res.json()) as { data?: RawExerciseDbItem[] };
  const rawList = Array.isArray(json?.data) ? json.data : [];
  return rawList
    .map(normalizeItem)
    .filter((x): x is ExerciseDefinition => Boolean(x));
}
