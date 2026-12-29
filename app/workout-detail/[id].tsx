import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, BookmarkPlus, Repeat, Trophy } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseLookup } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { getTrainedMusclesForExercises } from '@/utils/calculations';
import {
  formatDuration,
  formatShortDate,
  formatVolume,
  formatWeightCompact,
} from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { MuscleBodyMap } from '@/components/body/MuscleBodyMap';
import { ActiveWorkoutConflictSheet } from '@/components/workout/ActiveWorkoutConflictSheet';
import { hapticSuccess } from '@/utils/haptics';

export default function WorkoutDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { t, language } = useTranslation();
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const customExercises = useAppStore((s) => s.customExercises);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const unit = useAppStore((s) => s.settings.weightUnit);
  const saveWorkoutAsRoutine = useAppStore((s) => s.saveWorkoutAsRoutine);
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);
  const [savedNotice, setSavedNotice] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(false);

  const exerciseLookup = useMemo(
    () => getExerciseLookup(customExercises),
    [customExercises]
  );

  const workout = completedWorkouts.find((w) => w.id === id);

  const trained = useMemo(
    () =>
      workout
        ? getTrainedMusclesForExercises(workout.exercises, exerciseLookup, true)
        : { primary: [], secondary: [] },
    [workout, exerciseLookup]
  );

  if (!workout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
      </SafeAreaView>
    );
  }

  const handleSaveRoutine = () => {
    saveWorkoutAsRoutine(workout.id);
    hapticSuccess();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const repeatNow = () => {
    if (workout.routineId) {
      startWorkoutFromRoutine(workout.routineId);
    } else {
      const rt = saveWorkoutAsRoutine(workout.id);
      if (rt) startWorkoutFromRoutine(rt.id);
    }
    router.push('/active-workout');
  };

  const handleRepeat = () => {
    if (hasActiveWorkout) {
      setConflictOpen(true);
      return;
    }
    repeatNow();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          Workout Summary
        </Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.summaryCard}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{workout.name}</Text>
              <Text style={[styles.date, { color: colors.textSecondary }]}>
                {formatShortDate(workout.completedAt)}
              </Text>
            </View>
            {workout.newPRCount > 0 && (
              <View style={[styles.prBadge, { backgroundColor: colors.goldSoft }]}>
                <Trophy size={13} color={colors.gold} />
                <Text style={[styles.prText, TYPOGRAPHY.tabularNums, { color: colors.gold }]}>
                  {workout.newPRCount} PR
                </Text>
              </View>
            )}
          </View>

          <View style={styles.statsRow}>
            <View>
              <Text style={[styles.statLbl, { color: colors.textTertiary }]}>Duration</Text>
              <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                {formatDuration(workout.durationSeconds)}
              </Text>
            </View>
            <View>
              <Text style={[styles.statLbl, { color: colors.textTertiary }]}>Volume</Text>
              <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                {formatVolume(workout.totalVolumeKg, unit)}
              </Text>
            </View>
            <View>
              <Text style={[styles.statLbl, { color: colors.textTertiary }]}>Sets</Text>
              <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                {workout.completedSetsCount}
              </Text>
            </View>
          </View>

          <View style={{ alignItems: 'center', paddingVertical: 6 }}>
            <MuscleBodyMap
              mode="target"
              size="card"
              primaryMuscles={trained.primary}
              secondaryMuscles={trained.secondary}
              targetColor="accent"
            />
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={handleRepeat}
              style={[styles.btn, { backgroundColor: colors.accent }]}
            >
              <Repeat size={15} color="#FFFFFF" />
              <Text style={styles.btnPrimaryText}>Repeat Workout</Text>
            </Pressable>
            <Pressable
              onPress={handleSaveRoutine}
              style={[styles.btn, { backgroundColor: colors.tertiarySurface }]}
            >
              <BookmarkPlus size={15} color={colors.textPrimary} />
              <Text style={[styles.btnSecText, { color: colors.textPrimary }]}>
                {savedNotice ? 'Saved!' : 'Save Routine'}
              </Text>
            </Pressable>
          </View>
        </GlassCard>

        {workout.exercises.map((ex) => {
          const def = exerciseLookup[ex.exerciseId];
          if (!def) return null;
          return (
            <GlassCard key={ex.id} style={styles.exCard}>
              <Pressable
                onPress={() =>
                  router.push({ pathname: '/exercise/[id]', params: { id: def.id } })
                }
              >
                <Text style={[styles.exName, { color: colors.accent }]}>{def.name}</Text>
              </Pressable>
              {ex.sets
                .filter((s) => s.completed)
                .map((st, idx) => (
                  <View key={st.id} style={styles.setRow}>
                    <Text style={[styles.setIdx, TYPOGRAPHY.tabularNums, { color: colors.textTertiary }]}>
                      {st.setType === 'N' ? idx + 1 : st.setType}
                    </Text>
                    <Text style={[styles.setVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                      {st.weight > 0
                        ? `${formatWeightCompact(st.weight, unit)} × ${st.reps} reps`
                        : `${st.reps} reps`}
                    </Text>
                  </View>
                ))}
            </GlassCard>
          );
        })}
      </ScrollView>

      <ActiveWorkoutConflictSheet
        visible={conflictOpen}
        onResume={() => router.push('/active-workout')}
        onStartNew={repeatNow}
        onCancel={() => setConflictOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 17, fontWeight: '700' },
  scroll: { padding: 16, gap: 12, paddingBottom: 40 },
  summaryCard: { gap: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 22, fontWeight: '800' },
  date: { fontSize: 13, marginTop: 2 },
  prBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADII.full },
  prText: { fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statLbl: { fontSize: 11 },
  statVal: { fontSize: 16, fontWeight: '700', marginTop: 1 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: RADII.input },
  btnPrimaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  btnSecText: { fontSize: 13, fontWeight: '600' },
  exCard: { gap: 6 },
  exName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  setRow: { flexDirection: 'row', gap: 14, paddingVertical: 3 },
  setIdx: { width: 22, fontSize: 13, fontWeight: '700' },
  setVal: { fontSize: 14, fontWeight: '600' },
});
