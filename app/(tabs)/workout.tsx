import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Copy, Edit3, MoreHorizontal, Play, Plus, Trash2 } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { EXERCISE_MAP } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { GlassCard } from '@/components/ui/GlassCard';
import { ActionSheetModal } from '@/components/ui/ActionSheetModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticLight } from '@/utils/haptics';

export default function WorkoutTabScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const routines = useAppStore((s) => s.routines);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const startEmptyWorkout = useAppStore((s) => s.startEmptyWorkout);
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);
  const duplicateRoutine = useAppStore((s) => s.duplicateRoutine);
  const deleteRoutine = useAppStore((s) => s.deleteRoutine);

  const [menuRoutineId, setMenuRoutineId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const menuRoutine = routines.find((r) => r.id === menuRoutineId);

  const handleStartEmpty = () => {
    hapticLight();
    startEmptyWorkout('Quick Workout');
    router.push('/active-workout');
  };

  const handleStartRoutine = (id: string) => {
    hapticLight();
    startWorkoutFromRoutine(id);
    router.push('/active-workout');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          hasActiveWorkout && { paddingBottom: 116 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Workout</Text>
          <Pressable
            onPress={() => router.push('/routine-editor')}
            style={[styles.newBtn, { backgroundColor: colors.accentSoft }]}
          >
            <Plus size={16} color={colors.accent} />
            <Text style={[styles.newBtnText, { color: colors.accent }]}>New Routine</Text>
          </Pressable>
        </View>

        {/* Quick Start */}
        <GlassCard style={styles.quickCard}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>QUICK START</Text>
          <Pressable
            onPress={handleStartEmpty}
            style={[styles.primaryStartBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.primaryStartText}>Start Empty Workout</Text>
          </Pressable>
        </GlassCard>

        {/* Saved Routines */}
        <View style={styles.routinesHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            My Routines ({routines.length})
          </Text>
        </View>

        <View style={styles.list}>
          {routines.map((rt) => {
            const summaryNames = rt.exercises
              .slice(0, 4)
              .map((ex) => EXERCISE_MAP[ex.exerciseId]?.name ?? '')
              .filter(Boolean)
              .join(', ');
            const totalSets = rt.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
            const firstRepRange = rt.exercises[0]?.sets[0]?.targetRepRange || '8-12';

            return (
              <AnimatedPressable
                key={rt.id}
                pressScale={0.985}
                onPress={() =>
                  router.push({ pathname: '/routine/[id]', params: { id: rt.id } })
                }
              >
                <GlassCard style={styles.routineCard}>
                  <View style={styles.rtTop}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.rtTitleRow}>
                        <Text style={[styles.rtName, { color: colors.textPrimary }]}>{rt.name}</Text>
                        <View style={[styles.tagPill, { backgroundColor: colors.accentSoft }]}>
                          <Text style={[styles.tagText, { color: colors.accent }]}>{rt.splitTag}</Text>
                        </View>
                      </View>
                      <Text style={[styles.rtMeta, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                        {rt.exercises.length} exercises · {totalSets} sets · Target {firstRepRange} reps
                      </Text>
                    </View>
                    <AnimatedPressable
                      haptic="selection"
                      pressScale={0.9}
                      onPress={() => setMenuRoutineId(rt.id)}
                      style={styles.moreBtn}
                      accessibilityLabel="Routine options"
                    >
                      <MoreHorizontal size={20} color={colors.textSecondary} />
                    </AnimatedPressable>
                  </View>

                  <Text style={[styles.rtExercises, { color: colors.textTertiary }]} numberOfLines={2}>
                    {summaryNames || 'Tap Edit to add exercises.'}
                  </Text>

                  <View style={styles.rtActions}>
                    <AnimatedPressable
                      haptic="light"
                      onPress={() => handleStartRoutine(rt.id)}
                      style={[styles.startRtBtn, { backgroundColor: colors.accent }]}
                    >
                      <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
                      <Text style={styles.startRtText}>Start Routine</Text>
                    </AnimatedPressable>
                    <AnimatedPressable
                      haptic="selection"
                      onPress={() =>
                        router.push({ pathname: '/routine-editor', params: { id: rt.id } })
                      }
                      style={[styles.editRtBtn, { backgroundColor: colors.tertiarySurface }]}
                    >
                      <Edit3 size={15} color={colors.textPrimary} />
                      <Text style={[styles.editRtText, { color: colors.textPrimary }]}>Edit</Text>
                    </AnimatedPressable>
                  </View>
                </GlassCard>
              </AnimatedPressable>
            );
          })}
        </View>
      </ScrollView>

      <ActionSheetModal
        visible={Boolean(menuRoutineId)}
        title={menuRoutine?.name}
        onClose={() => setMenuRoutineId(null)}
        actions={[
          {
            label: 'Edit Routine',
            onPress: () => {
              if (menuRoutineId) {
                router.push({ pathname: '/routine-editor', params: { id: menuRoutineId } });
              }
            },
          },
          {
            label: 'Duplicate Routine',
            onPress: () => {
              if (menuRoutineId) duplicateRoutine(menuRoutineId);
            },
          },
          {
            label: 'Delete Routine',
            destructive: true,
            onPress: () => {
              if (menuRoutineId) setConfirmDeleteId(menuRoutineId);
            },
          },
        ]}
      />

      <ConfirmModal
        visible={Boolean(confirmDeleteId)}
        title="Delete Routine?"
        message="Past completed workouts will stay in your history, but this template will be removed."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteRoutine(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.full,
  },
  newBtnText: { fontSize: 13, fontWeight: '700' },
  quickCard: { gap: 10 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  primaryStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADII.input,
  },
  primaryStartText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  routinesHeader: { marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  list: { gap: 12 },
  routineCard: { gap: 10 },
  rtTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rtTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  rtName: { fontSize: 17, fontWeight: '700' },
  tagPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADII.full },
  tagText: { fontSize: 11, fontWeight: '700' },
  rtMeta: { fontSize: 12, marginTop: 3 },
  moreBtn: { padding: 4 },
  rtExercises: { fontSize: 13, lineHeight: 18 },
  rtActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  startRtBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.input,
  },
  startRtText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', includeFontPadding: false },
  editRtBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.input,
  },
  editRtText: { fontSize: 14, fontWeight: '600', includeFontPadding: false },
});
