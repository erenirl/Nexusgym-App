import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  Plus,
  QrCode,
  ShieldCheck,
} from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { EXERCISE_MAP } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { ALL_MUSCLES, MUSCLE_LABELS, RADII, TYPOGRAPHY } from '@/theme/tokens';
import { MuscleGroup } from '@/types';
import {
  ActivityTimeframe,
  computeActivitySeries,
  computeMuscleRecovery,
  computeStreakDays,
} from '@/utils/calculations';
import { formatRelativeDay, formatTime, getMondayIndex } from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { MuscleBodyMap } from '@/components/body/MuscleBodyMap';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { hapticLight, hapticSelection } from '@/utils/haptics';

const TIMEFRAMES: ActivityTimeframe[] = ['Week', 'Month', '3 Months', '6 Months'];

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const routines = useAppStore((s) => s.routines);
  const weeklyPlan = useAppStore((s) => s.weeklyPlan);
  const checkIns = useAppStore((s) => s.checkIns);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const startWorkoutFromRoutine = useAppStore((s) => s.startWorkoutFromRoutine);
  const startEmptyWorkout = useAppStore((s) => s.startEmptyWorkout);

  const todayMonIdx = getMondayIndex(new Date());
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(todayMonIdx);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>('chest');
  const [timeframe, setTimeframe] = useState<ActivityTimeframe>('Month');

  const recoveryMap = useMemo(
    () => computeMuscleRecovery(completedWorkouts, EXERCISE_MAP),
    [completedWorkouts]
  );

  const activitySeries = useMemo(
    () => computeActivitySeries(completedWorkouts, timeframe),
    [completedWorkouts, timeframe]
  );

  const streakWeeks = useMemo(
    () => computeStreakDays(completedWorkouts),
    [completedWorkouts]
  );

  const weekDates = useMemo(() => {
    const now = new Date();
    const diffToMon = now.getDay() === 0 ? 6 : now.getDay() - 1;
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon);
    return weeklyPlan.map((day, idx) => {
      const dt = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + idx);
      return { ...day, dateNum: dt.getDate() };
    });
  }, [weeklyPlan]);

  const activeDay = weekDates[selectedDayIdx] ?? weekDates[0];
  const selectedRecovery = recoveryMap[selectedMuscle];
  const latestCheckIn = checkIns[0];
  const totalMinutes = activitySeries.length > 0 ? activitySeries[activitySeries.length - 1].value : 0;

  const handleLaunchRoutine = (routineId?: string) => {
    hapticLight();
    if (routineId) startWorkoutFromRoutine(routineId);
    else startEmptyWorkout('Quick Workout');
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
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Workouts</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Nexusgym Dashboard
            </Text>
          </View>
          <View style={styles.headerPills}>
            <View style={[styles.streakPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Flame size={14} color={colors.muscleSecondary} fill={colors.muscleSecondary} />
              <Text style={[styles.streakText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                {streakWeeks}w
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Check-In Pill */}
        {latestCheckIn && (
          <Pressable
            onPress={() => router.push('/(tabs)/access')}
            style={[
              styles.checkInPill,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <ShieldCheck size={16} color={colors.success} />
            <Text style={[styles.checkInText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              Last entry: {formatRelativeDay(latestCheckIn.timestamp)} {formatTime(latestCheckIn.timestamp)} · {latestCheckIn.method}
            </Text>
            <ChevronRight size={15} color={colors.textTertiary} />
          </Pressable>
        )}

        {/* Your Plan — 7-day strip */}
        <GlassCard style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Your plan</Text>
            {activeDay?.routineId ? (
              <Pressable
                onPress={() => handleLaunchRoutine(activeDay.routineId)}
                style={[styles.planStartPill, { backgroundColor: colors.accentSoft }]}
              >
                <Text style={[styles.planStartText, { color: colors.accent }]}>
                  Start {activeDay.label}
                </Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.dayStrip}>
            {weekDates.map((d) => {
              const active = d.dayIndex === selectedDayIdx;
              const isToday = d.dayIndex === todayMonIdx;
              return (
                <Pressable
                  key={d.dayIndex}
                  onPress={() => {
                    hapticSelection();
                    setSelectedDayIdx(d.dayIndex);
                  }}
                  style={[
                    styles.dayPill,
                    {
                      backgroundColor: active ? colors.accent : colors.tertiarySurface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayShort,
                      { color: active ? 'rgba(255,255,255,0.8)' : colors.textTertiary },
                    ]}
                  >
                    {d.shortDay}
                  </Text>
                  <Text
                    style={[
                      styles.dayNum,
                      TYPOGRAPHY.tabularNums,
                      { color: active ? '#FFFFFF' : colors.textPrimary },
                    ]}
                  >
                    {d.dateNum}
                  </Text>
                  <Text
                    style={[
                      styles.dayLabel,
                      { color: active ? '#FFFFFF' : isToday ? colors.accent : colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {d.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GlassCard>

        {/* Start a Workout Quick Actions */}
        <GlassCard style={styles.sectionCard}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Start a Workout</Text>
          <View style={styles.quickRow}>
            {[
              {
                label: 'Strength',
                icon: <Dumbbell size={20} color="#FFFFFF" />,
                bg: colors.accent,
                onPress: () => handleLaunchRoutine(activeDay?.routineId || routines[0]?.id),
              },
              {
                label: 'Empty',
                icon: <Plus size={22} color={colors.textPrimary} />,
                bg: colors.tertiarySurface,
                onPress: () => handleLaunchRoutine(undefined),
              },
              {
                label: 'Routines',
                icon: <Play size={18} color={colors.textPrimary} fill={colors.textPrimary} />,
                bg: colors.tertiarySurface,
                onPress: () => router.push('/(tabs)/workout'),
              },
              {
                label: 'Check-In',
                icon: <QrCode size={20} color={colors.textPrimary} />,
                bg: colors.tertiarySurface,
                onPress: () => router.push('/(tabs)/access'),
              },
            ].map((item) => (
              <Pressable key={item.label} onPress={item.onPress} style={styles.quickItem}>
                <View style={[styles.quickCircle, { backgroundColor: item.bg }]}>
                  {item.icon}
                </View>
                <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </GlassCard>

        {/* Muscle Recovery Interactive Heatmap (image3) */}
        <GlassCard style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Muscle Recovery</Text>
            <Text style={[styles.hintTiny, { color: colors.textTertiary }]}>Tap a muscle</Text>
          </View>

          <View style={styles.bodyMapWrap}>
            <MuscleBodyMap
              mode="recovery"
              size="hero"
              recoveryMap={recoveryMap}
              selectedMuscle={selectedMuscle}
              onSelectMuscle={(m) => {
                hapticSelection();
                setSelectedMuscle(m);
              }}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.muscleChipRow}
          >
            {ALL_MUSCLES.map((m) => {
              const active = m === selectedMuscle;
              const rec = recoveryMap[m];
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    hapticSelection();
                    setSelectedMuscle(m);
                  }}
                  style={[
                    styles.muscleChip,
                    {
                      backgroundColor: active ? colors.accent : colors.tertiarySurface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.muscleChipText,
                      TYPOGRAPHY.tabularNums,
                      { color: active ? '#FFFFFF' : colors.textPrimary },
                    ]}
                  >
                    {MUSCLE_LABELS[m]} {Math.round(rec.recoveryPct)}%
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.recoveryDetail,
              { backgroundColor: colors.tertiarySurface, borderColor: colors.border },
            ]}
          >
            <View style={styles.recoveryDetailTop}>
              <Text style={[styles.recoveryMuscleName, { color: colors.textPrimary }]}>
                {MUSCLE_LABELS[selectedMuscle]}
              </Text>
              <Text style={[styles.recoveryDays, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                {selectedRecovery.daysToFull > 0
                  ? `Back to 100% · ${selectedRecovery.daysToFull.toFixed(1)} days`
                  : 'Fully recovered · Ready'}
              </Text>
            </View>
            <View style={styles.recoveryBarRow}>
              <Text style={[styles.recoveryPctBig, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                {selectedRecovery.recoveryPct.toFixed(1)}%
              </Text>
              <View style={[styles.recoveryTrack, { backgroundColor: colors.secondarySurface }]}>
                <View
                  style={[
                    styles.recoveryFill,
                    {
                      width: `${selectedRecovery.recoveryPct}%`,
                      backgroundColor:
                        selectedRecovery.recoveryPct < 48
                          ? colors.recoveryFatigued
                          : selectedRecovery.recoveryPct < 70
                          ? colors.recoveryModerate
                          : selectedRecovery.recoveryPct < 88
                          ? colors.recoveryRecovering
                          : colors.recoveryFresh,
                    },
                  ]}
                />
              </View>
            </View>
            <View style={styles.legendRow}>
              {[
                { label: 'Fatigued', color: colors.recoveryFatigued },
                { label: 'Recovering', color: colors.recoveryRecovering },
                { label: 'Fresh', color: colors.recoveryFresh },
              ].map((l) => (
                <View key={l.label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                  <Text style={[styles.legendText, { color: colors.textTertiary }]}>
                    {l.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </GlassCard>

        {/* Lift Tracker Quick List */}
        <GlassCard style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Lift Tracker</Text>
            <Pressable onPress={() => router.push('/(tabs)/workout')}>
              <Text style={[styles.linkText, { color: colors.accent }]}>All Routines</Text>
            </Pressable>
          </View>
          <View style={styles.routineList}>
            {routines.slice(0, 3).map((rt, i) => (
              <View
                key={rt.id}
                style={[
                  styles.routineRow,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                ]}
              >
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/routine/[id]', params: { id: rt.id } })
                  }
                  style={{ flex: 1 }}
                >
                  <Text style={[styles.routineName, { color: colors.textPrimary }]}>{rt.name}</Text>
                  <Text style={[styles.routineSub, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                    {rt.exercises.length} exercises · {rt.splitTag}
                  </Text>
                </Pressable>
                <AnimatedPressable
                  haptic="light"
                  onPress={() => handleLaunchRoutine(rt.id)}
                  style={[styles.startSmallBtn, { backgroundColor: colors.accent }]}
                >
                  <Text style={styles.startSmallText}>Start</Text>
                </AnimatedPressable>
              </View>
            ))}
          </View>
        </GlassCard>

        {/* Activity Graph (image3) */}
        <GlassCard style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Activity Graph</Text>
              <Text style={[styles.activityStat, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m cumulative duration
              </Text>
            </View>
          </View>

          <View style={[styles.segmentBar, { backgroundColor: colors.tertiarySurface }]}>
            {TIMEFRAMES.map((tf) => {
              const active = tf === timeframe;
              return (
                <Pressable
                  key={tf}
                  onPress={() => {
                    hapticSelection();
                    setTimeframe(tf);
                  }}
                  style={[styles.segPill, active && { backgroundColor: colors.card }]}
                >
                  <Text
                    style={[
                      styles.segPillText,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {tf}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ProgressLineChart points={activitySeries} height={170} unitSuffix="m" showArea />
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 13, marginTop: 1 },
  headerPills: { flexDirection: 'row', gap: 8 },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  streakText: { fontSize: 13, fontWeight: '700' },
  checkInPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  checkInText: { flex: 1, fontSize: 13, fontWeight: '600' },
  sectionCard: { gap: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  hintTiny: { fontSize: 12 },
  linkText: { fontSize: 13, fontWeight: '600' },
  planStartPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADII.full },
  planStartText: { fontSize: 12, fontWeight: '700' },
  dayStrip: { flexDirection: 'row', gap: 6 },
  dayPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 14,
    gap: 3,
  },
  dayShort: { fontSize: 10, fontWeight: '600' },
  dayNum: { fontSize: 15, fontWeight: '700' },
  dayLabel: { fontSize: 10, fontWeight: '600' },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 },
  quickItem: { flex: 1, alignItems: 'center', gap: 6 },
  quickCircle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 12, fontWeight: '600' },
  bodyMapWrap: { alignItems: 'center', paddingVertical: 4 },
  muscleChipRow: { gap: 6, paddingVertical: 2 },
  muscleChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.full },
  muscleChipText: { fontSize: 12, fontWeight: '600' },
  recoveryDetail: {
    padding: 12,
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  recoveryDetailTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recoveryMuscleName: { fontSize: 15, fontWeight: '700' },
  recoveryDays: { fontSize: 12, fontWeight: '500' },
  recoveryBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recoveryPctBig: { fontSize: 20, fontWeight: '800', width: 64 },
  recoveryTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  recoveryFill: { height: '100%', borderRadius: 4 },
  legendRow: { flexDirection: 'row', gap: 14, justifyContent: 'center', paddingTop: 2 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '500' },
  routineList: { gap: 0 },
  routineRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
  routineName: { fontSize: 15, fontWeight: '600' },
  routineSub: { fontSize: 12, marginTop: 2 },
  startSmallBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADII.full },
  startSmallText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  activityStat: { fontSize: 12, marginTop: 2 },
  segmentBar: { flexDirection: 'row', padding: 3, borderRadius: RADII.input },
  segPill: { flex: 1, paddingVertical: 7, borderRadius: 9, alignItems: 'center' },
  segPillText: { fontSize: 12, fontWeight: '600' },
});
