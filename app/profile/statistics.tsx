import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Trophy } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseLookup } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { ALL_MUSCLES, RADII, TYPOGRAPHY } from '@/theme/tokens';
import { MuscleGroup } from '@/types';
import { computeExercisePRs } from '@/utils/calculations';
import { formatDuration, formatVolume } from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';

export default function StatisticsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t, language, muscleLabel } = useTranslation();
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const customExercises = useAppStore((s) => s.customExercises);
  const unit = useAppStore((s) => s.settings.weightUnit);

  const exerciseLookup = useMemo(
    () => getExerciseLookup(customExercises),
    [customExercises]
  );

  const summary = useMemo(() => {
    const totalVol = completedWorkouts.reduce((acc, w) => acc + w.totalVolumeKg, 0);
    const totalDur = completedWorkouts.reduce((acc, w) => acc + w.durationSeconds, 0);
    const totalSets = completedWorkouts.reduce((acc, w) => acc + w.completedSetsCount, 0);

    const muscleSets = {} as Record<MuscleGroup, number>;
    for (const m of ALL_MUSCLES) muscleSets[m] = 0;

    for (const w of completedWorkouts) {
      for (const ex of w.exercises) {
        const def = exerciseLookup[ex.exerciseId];
        if (!def) continue;
        const doneCount = ex.sets.filter((s) => s.completed).length;
        for (const pm of def.primaryMuscles) muscleSets[pm] += doneCount;
      }
    }

    const sortedMuscles = ALL_MUSCLES.map((m) => ({
      muscle: m,
      sets: muscleSets[m],
    }))
      .filter((x) => x.sets > 0)
      .sort((a, b) => b.sets - a.sets);

    const maxSets = sortedMuscles[0]?.sets || 1;
    return { totalVol, totalDur, totalSets, sortedMuscles, maxSets };
  }, [completedWorkouts, exerciseLookup]);

  const topPRs = useMemo(() => {
    const ids = ['bench_press', 'back_squat', 'romanian_deadlift', 'overhead_press', 'chin_up'];
    return ids
      .map((id) => {
        const def = exerciseLookup[id];
        if (!def) return null;
        const prs = computeExercisePRs(id, completedWorkouts, unit, def.isBodyweight);
        return prs[0] ? { name: def.name, id, pr: prs[0] } : null;
      })
      .filter(Boolean) as { name: string; id: string; pr: { displayValue: string; label: string } }[];
  }, [completedWorkouts, unit, exerciseLookup]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Statistics</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.kpiRow}>
          <GlassCard style={styles.kpiCard}>
            <Text style={[styles.kpiLbl, { color: colors.textSecondary }]}>Total Volume</Text>
            <Text style={[styles.kpiVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {formatVolume(summary.totalVol, unit)}
            </Text>
          </GlassCard>
          <GlassCard style={styles.kpiCard}>
            <Text style={[styles.kpiLbl, { color: colors.textSecondary }]}>Total Time</Text>
            <Text style={[styles.kpiVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {formatDuration(summary.totalDur)}
            </Text>
          </GlassCard>
        </View>

        <GlassCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Muscle Distribution (Sets)
          </Text>
          <View style={{ gap: 10, marginTop: 4 }}>
            {summary.sortedMuscles.map((row) => (
              <View key={row.muscle} style={styles.barRow}>
                <Text style={[styles.barLabel, { color: colors.textPrimary }]}>
                  {muscleLabel(row.muscle)}
                </Text>
                <View style={[styles.track, { backgroundColor: colors.tertiarySurface }]}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${(row.sets / summary.maxSets) * 100}%`,
                        backgroundColor: colors.accent,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barVal, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                  {row.sets}
                </Text>
              </View>
            ))}
          </View>
        </GlassCard>

        <GlassCard style={styles.card}>
          <View style={styles.prHead}>
            <Trophy size={16} color={colors.gold} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>PR Leaderboard</Text>
          </View>
          {topPRs.map((item, i) => (
            <Pressable
              key={item.id}
              onPress={() =>
                router.push({ pathname: '/exercise/[id]', params: { id: item.id } })
              }
              style={[
                styles.prRow,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.prName, { color: colors.textPrimary }]}>{item.name}</Text>
                <Text style={[styles.prSub, { color: colors.textSecondary }]}>{item.pr.label}</Text>
              </View>
              <Text style={[styles.prVal, TYPOGRAPHY.tabularNums, { color: colors.accent }]}>
                {item.pr.displayValue}
              </Text>
            </Pressable>
          ))}
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 17, fontWeight: '700' },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: { flex: 1, gap: 4 },
  kpiLbl: { fontSize: 12, fontWeight: '500' },
  kpiVal: { fontSize: 18, fontWeight: '800' },
  card: { gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 84, fontSize: 13, fontWeight: '600' },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  barVal: { width: 32, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  prHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  prName: { fontSize: 14, fontWeight: '600' },
  prSub: { fontSize: 11, marginTop: 1 },
  prVal: { fontSize: 15, fontWeight: '800' },
});
