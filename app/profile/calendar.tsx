import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { formatDuration, formatTime, formatVolume, getDayKey } from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function CalendarScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const checkIns = useAppStore((s) => s.checkIns);
  const unit = useAppStore((s) => s.settings.weightUnit);

  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState(getDayKey(now));

  const workoutDays = useMemo(() => {
    const map = new Map<string, typeof completedWorkouts>();
    for (const w of completedWorkouts) {
      const k = getDayKey(new Date(w.completedAt));
      map.set(k, [...(map.get(k) ?? []), w]);
    }
    return map;
  }, [completedWorkouts]);

  const checkInDays = useMemo(() => {
    const map = new Map<string, typeof checkIns>();
    for (const c of checkIns) {
      const k = getDayKey(new Date(c.timestamp));
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return map;
  }, [checkIns]);

  const cells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = first.getDay() === 0 ? 6 : first.getDay() - 1;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const out: (null | { day: number; key: string })[] = [];
    for (let i = 0; i < startOffset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({ day: d, key: getDayKey(new Date(y, m, d)) });
    }
    return out;
  }, [cursor]);

  const dayWorkouts = workoutDays.get(selectedKey) ?? [];
  const dayCheckIns = checkInDays.get(selectedKey) ?? [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Calendar</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <GlassCard style={styles.calCard}>
          <View style={styles.monthRow}>
            <Pressable
              onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              style={styles.navBtn}
            >
              <ChevronLeft size={20} color={colors.textPrimary} />
            </Pressable>
            <Text style={[styles.monthTitle, { color: colors.textPrimary }]}>
              {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
            </Text>
            <Pressable
              onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              style={styles.navBtn}
            >
              <ChevronRight size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.weekHead}>
            {WEEKDAYS.map((w, i) => (
              <Text key={i} style={[styles.weekLbl, { color: colors.textTertiary }]}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((cell, i) => {
              if (!cell) return <View key={`e_${i}`} style={styles.cell} />;
              const hasW = workoutDays.has(cell.key);
              const hasC = checkInDays.has(cell.key);
              const selected = selectedKey === cell.key;
              return (
                <Pressable
                  key={cell.key}
                  onPress={() => setSelectedKey(cell.key)}
                  style={styles.cell}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      hasW && { backgroundColor: colors.accent },
                      selected && !hasW && { borderWidth: 1.5, borderColor: colors.accent },
                      selected && hasW && { borderWidth: 2, borderColor: colors.textPrimary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNum,
                        TYPOGRAPHY.tabularNums,
                        { color: hasW ? '#FFFFFF' : colors.textPrimary },
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </View>
                  <View style={styles.dotSlot}>
                    {hasC && <View style={[styles.ciDot, { backgroundColor: colors.success }]} />}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.legend}>
            <View style={styles.legItem}>
              <View style={[styles.legDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.legText, { color: colors.textSecondary }]}>Workout</Text>
            </View>
            <View style={styles.legItem}>
              <View style={[styles.legDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.legText, { color: colors.textSecondary }]}>Gym Check-In</Text>
            </View>
          </View>
        </GlassCard>

        <GlassCard style={styles.detailCard}>
          <Text style={[styles.detailTitle, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
            {selectedKey}
          </Text>
          {dayWorkouts.length === 0 && dayCheckIns.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Rest day — no workouts or check-ins logged.
            </Text>
          ) : (
            <>
              {dayWorkouts.map((w) => (
                <Pressable
                  key={w.id}
                  onPress={() =>
                    router.push({ pathname: '/workout-detail/[id]', params: { id: w.id } })
                  }
                  style={[styles.itemRow, { backgroundColor: colors.tertiarySurface }]}
                >
                  <Text style={[styles.itemName, { color: colors.accent }]}>{w.name}</Text>
                  <Text style={[styles.itemMeta, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                    {formatDuration(w.durationSeconds)} · {formatVolume(w.totalVolumeKg, unit)} · {w.completedSetsCount} sets
                  </Text>
                </Pressable>
              ))}
              {dayCheckIns.map((c) => (
                <View key={c.id} style={[styles.itemRow, { backgroundColor: colors.tertiarySurface }]}>
                  <Text style={[styles.itemName, { color: colors.success }]}>
                    Gym Entry · {c.method}
                  </Text>
                  <Text style={[styles.itemMeta, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                    {c.gateName} at {formatTime(c.timestamp)}
                  </Text>
                </View>
              ))}
            </>
          )}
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
  calCard: { gap: 12 },
  monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navBtn: { padding: 6 },
  monthTitle: { fontSize: 16, fontWeight: '700' },
  weekHead: { flexDirection: 'row' },
  weekLbl: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.285%', alignItems: 'center', paddingVertical: 4 },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayNum: { fontSize: 13, fontWeight: '600' },
  dotSlot: { height: 6, justifyContent: 'center', marginTop: 2 },
  ciDot: { width: 5, height: 5, borderRadius: 3 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 4 },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legDot: { width: 8, height: 8, borderRadius: 4 },
  legText: { fontSize: 12 },
  detailCard: { gap: 10 },
  detailTitle: { fontSize: 15, fontWeight: '700' },
  emptyText: { fontSize: 13 },
  itemRow: { padding: 12, borderRadius: RADII.input, gap: 2 },
  itemName: { fontSize: 14, fontWeight: '700' },
  itemMeta: { fontSize: 12 },
});
