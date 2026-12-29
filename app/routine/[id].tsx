import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Edit3, Play, Timer } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseById } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { calcWorkoutReps, SeriesPoint } from '@/utils/calculations';
import {
  displayWeightNum,
  formatDurationInput,
  formatRestLabel,
  formatShortDate,
  formatWeightCompact,
} from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { ExerciseVisual } from '@/components/exercise/ExerciseVisual';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { ActiveWorkoutConflictSheet } from '@/components/workout/ActiveWorkoutConflictSheet';

type MetricMode = 'volume' | 'duration' | 'reps';

export default function RoutineDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { t, language, fmt } = useTranslation();

  const routines = useAppStore((s) => s.routines);
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const customExercises = useAppStore((s) => s.customExercises);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const unit = useAppStore((s) => s.settings.weightUnit);
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);

  const [metric, setMetric] = useState<MetricMode>('volume');
  const [conflictOpen, setConflictOpen] = useState(false);

  const routine = routines.find((r) => r.id === id);

  const trendSeries = useMemo<SeriesPoint[]>(() => {
    if (!routine) return [];
    return [...completedWorkouts]
      .filter((w) => w.routineId === routine.id)
      .sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime())
      .map((w) => {
        if (metric === 'volume') {
          const val = Math.round(displayWeightNum(w.totalVolumeKg, unit));
          return {
            xLabel: formatShortDate(w.completedAt, language),
            value: val,
            dateIso: w.completedAt,
            detailLabel: `${val} ${unit}`,
          };
        }
        if (metric === 'duration') {
          const mins = Math.round(w.durationSeconds / 60);
          return {
            xLabel: formatShortDate(w.completedAt, language),
            value: mins,
            dateIso: w.completedAt,
            detailLabel: `${mins} ${t.common.min}`,
          };
        }
        const reps = calcWorkoutReps(w.exercises);
        return {
          xLabel: formatShortDate(w.completedAt, language),
          value: reps,
          dateIso: w.completedAt,
          detailLabel: `${reps} ${t.common.reps}`,
        };
      });
  }, [routine, completedWorkouts, metric, unit, language, t.common.min, t.common.reps]);

  if (!routine) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const startNow = () => {
    startWorkoutFromRoutine(routine.id);
    router.push('/active-workout');
  };

  const handleStart = () => {
    if (hasActiveWorkout) {
      setConflictOpen(true);
      return;
    }
    startNow();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          {routine.name}
        </Text>
        <AnimatedPressable
          haptic="selection"
          onPress={() => router.push({ pathname: '/routine-editor', params: { id: routine.id } })}
          style={styles.editBtn}
        >
          <Edit3 size={18} color={colors.accent} />
        </AnimatedPressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.trendCard}>
          <View style={styles.trendHead}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{t.routine.progress}</Text>
          </View>

          <ProgressLineChart
            points={trendSeries}
            height={176}
            unitSuffix={metric === 'duration' ? 'm' : ''}
            showArea
          />

          <View style={styles.pillRow}>
            {([
              { id: 'volume', label: t.profile.volume },
              { id: 'duration', label: t.profile.duration },
              { id: 'reps', label: t.profile.reps },
            ] as const).map((m) => {
              const active = metric === m.id;
              return (
                <AnimatedPressable
                  key={m.id}
                  haptic="selection"
                  pressScale={0.95}
                  onPress={() => setMetric(m.id)}
                  style={[
                    styles.metricPill,
                    { backgroundColor: active ? colors.accent : colors.tertiarySurface },
                  ]}
                >
                  <Text
                    style={[
                      styles.metricText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {m.label}
                  </Text>
                </AnimatedPressable>
              );
            })}
          </View>
        </GlassCard>

        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {fmt(t.routine.exercisesCount, { n: routine.exercises.length })}
        </Text>

        {routine.exercises.map((ex) => {
          const def = getExerciseById(ex.exerciseId, customExercises);
          if (!def) return null;
          const isDur = def.trackingType === 'duration';
          return (
            <GlassCard key={ex.id} style={styles.exCard}>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/exercise/[id]', params: { id: def.id } })
                }
                style={styles.exHead}
              >
                <ExerciseVisual exercise={def} size="thumbnail" circular playing={false} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exName, { color: colors.accent }]}>{def.name}</Text>
                  <View style={styles.restRow}>
                    <Timer size={12} color={colors.textTertiary} />
                    <Text style={[styles.restText, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                      {t.restTimer.label}: {formatRestLabel(ex.restSeconds, language)}
                    </Text>
                  </View>
                </View>
              </Pressable>

              <View style={styles.tableHead}>
                <Text style={[styles.colHead, { width: 38, color: colors.textTertiary }]}>
                  {t.active.setCol}
                </Text>
                {isDur ? (
                  <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>
                    {t.active.timeCol}
                  </Text>
                ) : (
                  <>
                    <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>
                      {unit.toUpperCase()}
                    </Text>
                    <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>
                      {t.active.repsCol}
                    </Text>
                  </>
                )}
              </View>

              {ex.sets.map((st, idx) => (
                <View
                  key={st.id}
                  style={[
                    styles.setRow,
                    idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                  ]}
                >
                  <Text style={[styles.setIdx, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                    {st.setType === 'N' ? idx + 1 : st.setType}
                  </Text>
                  {isDur ? (
                    <Text style={[styles.setVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                      {formatDurationInput(st.targetDurationSeconds ?? 60)}
                    </Text>
                  ) : (
                    <>
                      <Text style={[styles.setVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                        {st.targetWeight > 0 ? formatWeightCompact(st.targetWeight, unit) : 'BW'}
                      </Text>
                      <Text style={[styles.setVal, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                        {st.targetRepRange || `${st.targetReps}`}
                      </Text>
                    </>
                  )}
                </View>
              ))}
            </GlassCard>
          );
        })}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.canvas, borderTopColor: colors.border }]}>
        <AnimatedPressable
          haptic="light"
          onPress={handleStart}
          style={[styles.startBtn, { backgroundColor: colors.accent }]}
        >
          <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={styles.startText}>{t.workout.startRoutine}</Text>
        </AnimatedPressable>
      </View>

      <ActiveWorkoutConflictSheet
        visible={conflictOpen}
        onResume={() => router.push('/active-workout')}
        onStartNew={startNow}
        onCancel={() => setConflictOpen(false)}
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
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backBtn: { padding: 6 },
  editBtn: { padding: 6 },
  topTitle: { flex: 1, fontSize: 17, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 },
  scroll: { padding: 16, gap: 12, paddingBottom: 28 },
  trendCard: { gap: 12 },
  trendHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  pillRow: { flexDirection: 'row', gap: 8 },
  metricPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADII.full },
  metricText: { fontSize: 12, fontWeight: '700', includeFontPadding: false },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginTop: 4 },
  exCard: { gap: 8 },
  exHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exName: { fontSize: 15, fontWeight: '700' },
  restRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  restText: { fontSize: 12 },
  tableHead: { flexDirection: 'row', paddingTop: 4 },
  colHead: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  setRow: { flexDirection: 'row', paddingVertical: 8, alignItems: 'center' },
  setIdx: { width: 38, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  setVal: { flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '600' },
  footer: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADII.input,
  },
  startText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', includeFontPadding: false },
});
