import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  MoreHorizontal,
  Plus,
} from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseById } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII } from '@/theme/tokens';
import { ActionSheetModal } from '@/components/ui/ActionSheetModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { ActiveWorkoutConflictSheet } from '@/components/workout/ActiveWorkoutConflictSheet';
import { hapticLight } from '@/utils/haptics';

export default function WorkoutTabScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t, fmt } = useTranslation();

  const routines = useAppStore((s) => s.routines);
  const customExercises = useAppStore((s) => s.customExercises);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const startEmptyWorkout = useAppStore((s) => s.startEmptyWorkout);
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);
  const duplicateRoutine = useAppStore((s) => s.duplicateRoutine);
  const deleteRoutine = useAppStore((s) => s.deleteRoutine);

  const [routinesExpanded, setRoutinesExpanded] = useState(true);
  const [menuRoutineId, setMenuRoutineId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pendingStart, setPendingStart] = useState<{ type: 'empty' | 'routine'; id?: string } | null>(null);

  const menuRoutine = routines.find((r) => r.id === menuRoutineId);

  const launchNow = (req: { type: 'empty' | 'routine'; id?: string }) => {
    hapticLight();
    if (req.type === 'routine' && req.id) startWorkoutFromRoutine(req.id);
    else startEmptyWorkout(t.workout.quickWorkoutName);
    router.push('/active-workout');
  };

  const requestStart = (req: { type: 'empty' | 'routine'; id?: string }) => {
    if (hasActiveWorkout) {
      setPendingStart(req);
      return;
    }
    launchNow(req);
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
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t.workout.title}</Text>

        {/* Routines Header + Side-by-Side Buttons (picture 2) */}
        <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
          {t.workout.routines}
        </Text>

        <View style={styles.topActionRow}>
          <AnimatedPressable
            haptic="light"
            onPress={() => router.push('/routine-editor')}
            style={[styles.topActionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <ClipboardList size={18} color={colors.textPrimary} />
            <Text style={[styles.topActionText, { color: colors.textPrimary }]} numberOfLines={1}>
              {t.workout.newRoutine}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            haptic="light"
            onPress={() => requestStart({ type: 'empty' })}
            style={[styles.topActionBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Plus size={19} color={colors.textPrimary} />
            <Text style={[styles.topActionText, { color: colors.textPrimary }]} numberOfLines={1}>
              {t.workout.startEmpty}
            </Text>
          </AnimatedPressable>
        </View>

        {/* Collapsible My Routines (N) */}
        <Pressable
          onPress={() => setRoutinesExpanded((v) => !v)}
          style={styles.collapseRow}
        >
          {routinesExpanded ? (
            <ChevronDown size={18} color={colors.textSecondary} />
          ) : (
            <ChevronRight size={18} color={colors.textSecondary} />
          )}
          <Text style={[styles.collapseText, { color: colors.textSecondary }]}>
            {fmt(t.workout.myRoutines, { n: routines.length })}
          </Text>
        </Pressable>

        {routinesExpanded && (
          <View style={styles.list}>
            {routines.map((rt) => {
              const summaryNames = rt.exercises
                .map((ex) => getExerciseById(ex.exerciseId, customExercises)?.name ?? '')
                .filter(Boolean)
                .join(', ');

              return (
                <View
                  key={rt.id}
                  style={[
                    styles.routineCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.rtTop}>
                    <Pressable
                      onPress={() =>
                        router.push({ pathname: '/routine/[id]', params: { id: rt.id } })
                      }
                      style={styles.rtInfoTap}
                    >
                      <Text style={[styles.rtName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {rt.name}
                      </Text>
                      <Text style={[styles.rtExercises, { color: colors.textSecondary }]} numberOfLines={2}>
                        {summaryNames || t.workout.emptyHint}
                      </Text>
                    </Pressable>
                    <AnimatedPressable
                      haptic="selection"
                      pressScale={0.9}
                      onPress={() => setMenuRoutineId(rt.id)}
                      style={styles.moreBtn}
                      accessibilityLabel={t.workout.routineOptions}
                    >
                      <MoreHorizontal size={20} color={colors.textSecondary} />
                    </AnimatedPressable>
                  </View>

                  <AnimatedPressable
                    haptic="light"
                    onPress={() => requestStart({ type: 'routine', id: rt.id })}
                    style={[styles.startRtBtn, { backgroundColor: colors.accent }]}
                  >
                    <Text style={styles.startRtText}>{t.workout.startRoutine}</Text>
                  </AnimatedPressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ActiveWorkoutConflictSheet
        visible={Boolean(pendingStart)}
        onResume={() => router.push('/active-workout')}
        onStartNew={() => {
          if (pendingStart) launchNow(pendingStart);
        }}
        onCancel={() => setPendingStart(null)}
      />

      <ActionSheetModal
        visible={Boolean(menuRoutineId)}
        title={menuRoutine?.name}
        onClose={() => setMenuRoutineId(null)}
        actions={[
          {
            label: t.workout.editRoutine,
            onPress: () => {
              if (menuRoutineId) {
                router.push({ pathname: '/routine-editor', params: { id: menuRoutineId } });
              }
            },
          },
          {
            label: t.workout.duplicateRoutine,
            onPress: () => {
              if (menuRoutineId) duplicateRoutine(menuRoutineId);
            },
          },
          {
            label: t.workout.deleteRoutine,
            destructive: true,
            onPress: () => {
              if (menuRoutineId) setConfirmDeleteId(menuRoutineId);
            },
          },
        ]}
      />

      <ConfirmModal
        visible={Boolean(confirmDeleteId)}
        title={t.workout.deleteRoutineTitle}
        message={t.workout.deleteRoutineMsg}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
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
  scroll: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  sectionHeading: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  topActionRow: { flexDirection: 'row', gap: 10 },
  topActionBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  topActionText: { fontSize: 14, fontWeight: '600', includeFontPadding: false, flexShrink: 1 },
  collapseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    marginTop: 4,
  },
  collapseText: { fontSize: 15, fontWeight: '600' },
  list: { gap: 12 },
  routineCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  rtTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  rtInfoTap: { flex: 1, gap: 5 },
  rtName: { fontSize: 18, fontWeight: '700' },
  rtExercises: { fontSize: 14, lineHeight: 20 },
  moreBtn: { padding: 4 },
  startRtBtn: {
    width: '100%',
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startRtText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', includeFontPadding: false },
});
