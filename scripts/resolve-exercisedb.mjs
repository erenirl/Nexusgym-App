import fs from 'node:fs/promises';
import path from 'node:path';

const API_BASE = 'https://oss.exercisedb.dev/api/v1/exercises/search';
const OUT_FILE = path.resolve('src/data/exerciseMediaMap.json');

const SEEDED_EXERCISES = [
  // CHEST
  { id: 'bench_press', queries: ['barbell bench press', 'bench press'] },
  { id: 'incline_db_press', queries: ['dumbbell incline bench press', 'incline dumbbell press'] },
  { id: 'db_bench_press', queries: ['dumbbell bench press'] },
  { id: 'cable_chest_fly', queries: ['cable middle fly', 'cable fly', 'cable crossover'] },
  { id: 'dips', queries: ['chest dip', 'dips'] },
  { id: 'dips_weighted', queries: ['weighted chest dip', 'weighted dip', 'chest dip'] },
  { id: 'push_up', queries: ['push-up', 'push up'] },

  // BACK
  { id: 'chin_up', queries: ['chin-up', 'chin up'] },
  { id: 'chin_up_weighted', queries: ['weighted chin up', 'weighted chin-up', 'chin-up'] },
  { id: 'pull_up', queries: ['pull-up', 'pull up'] },
  { id: 'pull_up_weighted', queries: ['weighted pull up', 'weighted pull-up', 'pull-up'] },
  { id: 'lat_pulldown', queries: ['cable lat pulldown', 'lat pulldown'] },
  { id: 'seated_cable_row', queries: ['cable seated row', 'seated cable row'] },
  { id: 'straight_arm_pulldown', queries: ['cable straight arm pulldown', 'straight arm pulldown'] },
  { id: 'barbell_row', queries: ['barbell bent over row', 'barbell row'] },
  { id: 'dumbbell_row', queries: ['dumbbell bent over row', 'dumbbell one arm row'] },
  { id: 'face_pull', queries: ['cable face pull', 'rope rear delt pull', 'cable rear delt row', 'cable standing rear delt'] },

  // SHOULDERS
  { id: 'overhead_press', queries: ['barbell standing military press', 'barbell standing overhead press', 'barbell military press', 'standing barbell shoulder press'] },
  { id: 'lateral_raise', queries: ['dumbbell lateral raise', 'lateral raise'] },
  { id: 'seated_db_press', queries: ['dumbbell seated shoulder press', 'seated shoulder press'] },
  { id: 'rear_delt_fly', queries: ['dumbbell rear delt fly', 'rear delt raise', 'reverse fly'] },
  { id: 'cable_lateral_raise', queries: ['cable lateral raise', 'cable one arm lateral raise'] },

  // BICEPS
  { id: 'barbell_curl', queries: ['barbell curl'] },
  { id: 'incline_db_curl', queries: ['dumbbell incline curl', 'incline curl'] },
  { id: 'hammer_curl', queries: ['dumbbell hammer curl', 'hammer curl'] },
  { id: 'cable_bicep_curl', queries: ['cable curl', 'cable bicep curl'] },
  { id: 'preacher_curl', queries: ['barbell preacher curl', 'ez barbell preacher curl', 'dumbbell preacher curl'] },

  // TRICEPS
  { id: 'tricep_pushdown', queries: ['cable rope pushdown', 'triceps pushdown', 'cable pushdown'] },
  { id: 'overhead_tricep_ext', queries: ['cable overhead triceps extension', 'overhead triceps extension'] },
  { id: 'skull_crushers', queries: ['barbell lying triceps extension', 'skull crusher', 'ez bar lying triceps'] },
  { id: 'close_grip_bench', queries: ['barbell close grip bench press', 'close-grip bench press'] },

  // QUADS & GLUTES
  { id: 'back_squat', queries: ['barbell full squat', 'barbell squat', 'back squat'] },
  { id: 'bulgarian_split_squat', queries: ['dumbbell single leg split squat', 'bulgarian split squat', 'split squat'] },
  { id: 'leg_press', queries: ['sled 45° leg press', 'leg press'] },
  { id: 'leg_extension', queries: ['lever leg extension', 'leg extension'] },
  { id: 'walking_lunges', queries: ['dumbbell walking lunge', 'dumbbell lunge', 'walking lunge'] },
  { id: 'hip_thrust', queries: ['barbell glute bridge', 'glute bridge', 'hip thrust'] },
  { id: 'hack_squat', queries: ['sled hack squat', 'hack squat'] },

  // HAMSTRINGS & CALVES
  { id: 'romanian_deadlift', queries: ['barbell romanian deadlift', 'romanian deadlift'] },
  { id: 'conventional_deadlift', queries: ['barbell deadlift', 'deadlift'] },
  { id: 'lying_leg_curl', queries: ['lever lying leg curl', 'lying leg curl', 'leg curl'] },
  { id: 'standing_calf_raise', queries: ['lever standing calf raise', 'barbell standing calf raise', 'standing calf raise'] },
  { id: 'seated_calf_raise', queries: ['lever seated calf raise', 'seated calf raise'] },

  // CORE
  { id: 'hanging_leg_raise', queries: ['hanging leg raise', 'leg raise'] },
  { id: 'cable_crunch', queries: ['cable kneeling crunch', 'cable crunch'] },
  { id: 'plank', queries: ['front plank', 'plank'] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

const EQUIPMENT_STOPWORDS = new Set([
  'barbell', 'dumbbell', 'cable', 'machine', 'lever', 'sled', 'smith',
  'band', 'kettlebell', 'weighted', 'ez', 'bodyweight', 'assisted',
]);

function scoreCandidate(query, item) {
  const qTokens = tokenize(query);
  const qMoveTokens = qTokens.filter((t) => !EQUIPMENT_STOPWORDS.has(t));
  const nTokens = new Set(tokenize(item.name));
  const eqTokens = new Set(tokenize((item.equipments || []).join(' ')));
  let moveMatches = 0;
  let score = 0;
  for (const t of qTokens) {
    if (nTokens.has(t)) {
      if (!EQUIPMENT_STOPWORDS.has(t)) {
        moveMatches += 1;
        score += 4;
      } else {
        score += 1.5;
      }
    } else if (eqTokens.has(t) && EQUIPMENT_STOPWORDS.has(t)) {
      score += 0.75;
    }
  }
  // Never let equipment words alone win a match
  if (qMoveTokens.length > 0 && moveMatches === 0) return -100;
  const exact = item.name.toLowerCase().trim() === query.toLowerCase().trim();
  if (exact) score += 10;
  score -= Math.max(0, nTokens.size - qTokens.length) * 0.25;
  return score;
}

async function fetchJsonWithRetry(url, attempt = 0) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if ((res.status === 429 || res.status === 503 || res.status === 502) && attempt < 5) {
    const wait = 4000 + attempt * 4000;
    console.log(`  [${res.status}] Waiting ${wait}ms before retry #${attempt + 1}...`);
    await sleep(wait);
    return fetchJsonWithRetry(url, attempt + 1);
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function verifyGifUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (head.status === 200) return true;
  } catch {
    // Fallback to range GET
  }
  try {
    const get = await fetch(url, { headers: { Range: 'bytes=0-63' } });
    return get.status === 200 || get.status === 206;
  } catch {
    return false;
  }
}

async function resolveOne(entry) {
  for (const query of entry.queries) {
    const url = `${API_BASE}?search=${encodeURIComponent(query)}&limit=8`;
    try {
      const json = await fetchJsonWithRetry(url);
      const list = Array.isArray(json?.data) ? json.data : [];
      if (list.length === 0) {
        await sleep(350);
        continue;
      }

      const ranked = [...list]
        .map((item) => ({ item, score: scoreCandidate(query, item) }))
        .filter((x) => x.score > -50)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.item);

      for (const candidate of ranked.slice(0, 4)) {
        const primaryUrl = candidate.gifUrl;
        const fallbackUrl = candidate.exerciseId
          ? `https://static.exercisedb.dev/media/${candidate.exerciseId}.gif`
          : null;

        if (await verifyGifUrl(primaryUrl)) {
          return {
            exerciseDbId: candidate.exerciseId,
            gifUrl: primaryUrl,
            matchedName: candidate.name,
          };
        }
        if (fallbackUrl && fallbackUrl !== primaryUrl && (await verifyGifUrl(fallbackUrl))) {
          return {
            exerciseDbId: candidate.exerciseId,
            gifUrl: fallbackUrl,
            matchedName: candidate.name,
          };
        }
      }
    } catch (err) {
      console.log(`  [warn] ${entry.id} query "${query}": ${err.message}`);
    }
    await sleep(400);
  }
  return null;
}

const FORCE_REFRESH_IDS = new Set([
  'hip_thrust',
  'face_pull',
  'overhead_press',
  'standing_calf_raise',
  'preacher_curl',
  'chin_up_weighted',
  'pull_up_weighted',
  'dips_weighted',
]);

async function main() {
  let mediaMap = {};
  try {
    const existingRaw = await fs.readFile(OUT_FILE, 'utf8');
    mediaMap = JSON.parse(existingRaw);
    for (const id of FORCE_REFRESH_IDS) {
      delete mediaMap[id];
    }
  } catch {
    mediaMap = {};
  }

  const todo = SEEDED_EXERCISES.filter((e) => !mediaMap[e.id]);
  console.log(`Already verified: ${Object.keys(mediaMap).length}/${SEEDED_EXERCISES.length}. Remaining: ${todo.length}`);

  for (let i = 0; i < todo.length; i++) {
    const entry = todo[i];
    const result = await resolveOne(entry);
    if (result) {
      mediaMap[entry.id] = result;
      await fs.writeFile(OUT_FILE, JSON.stringify(mediaMap, null, 2) + '\n', 'utf8');
      console.log(`[${i + 1}/${todo.length}] OK   ${entry.id} -> ${result.matchedName} (${result.exerciseDbId})`);
    } else {
      console.log(`[${i + 1}/${todo.length}] MISS ${entry.id}`);
    }
    await sleep(1600);
  }

  await fs.writeFile(OUT_FILE, JSON.stringify(mediaMap, null, 2) + '\n', 'utf8');
  console.log(`\nDone! Verified ${Object.keys(mediaMap).length}/${SEEDED_EXERCISES.length} ExerciseDB GIFs saved to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
