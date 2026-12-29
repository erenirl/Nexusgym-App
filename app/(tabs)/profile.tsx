import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  BarChart3,
  Calendar,
  Dumbbell,
  Moon,
  Ruler,
  Settings,
  Sun,
  Trophy,
} from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import {
  computeWeeklyStreak,
  computeWeeklyBars,
  WeeklyBarMetric,
} from '@/utils/calculations';
import {
  formatDuration,
  formatRelativeDay,
  formatVolume,
} from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { WeeklyBarChart } from '@/components/charts/WeeklyBarChart';
import { hapticSelection } from '@/utils/haptics';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, language } = useTranslation();
  const user = useAppStore((s) => s.user);
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const checkIns = useAppStore((s) => s.checkIns);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const unit = useAppStore((s) => s.settings.weightUnit);

  const [barMetric, setBarMetric] = useState<WeeklyBarMetric>('duration');

  const bars = useMemo(
    () => computeWeeklyBars(completedWorkouts, barMetric, unit, 12, language),
    [completedWorkouts, barMetric, unit, language]
  );

  const streakWeeks = useMemo(
    () => computeWeeklyStreak(completedWorkouts),
    [completedWorkouts]
  );

  const thisWeek = bars[bars.length - 1];
  const sortedWorkouts = useMemo(
    () =>
      [...completedWorkouts].sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      ),
    [completedWorkouts]
  );

  const tiles = [
    {
      label: t.profile.statistics,
      icon: <BarChart3 size={18} color={colors.accent} />,
      route: '/profile/statistics' as const,
    },
    {
      label: t.profile.exercises,
      icon: <Dumbbell size={18} color={colors.accent} />,
      route: '/profile/exercises' as const,
    },
    {
      label: t.profile.measures,
      icon: <Ruler size={18} color={colors.accent} />,
      route: '/profile/measures' as const,
    },
    {
      label: t.profile.calendar,
      icon: <Calendar size={18} color={colors.accent} />,
      route: '/profile/calendar' as const,
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          hasActiveWorkout && { paddingBottom: 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar (image6) */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.push('/profile/settings')}>
            <Text style={[styles.editText, { color: colors.accent }]}>{t.profile.editProfile}</Text>
          </Pressable>
          <Text style={[styles.handle, { color: colors.textPrimary }]}>@{user.username}</Text>
          <View style={styles.topIcons}>
            <Pressable onPress={toggleTheme} style={styles.iconBtn} accessibilityLabel="Toggle theme">
              {isDark ? (
                <Sun size={20} color={colors.accent} />
              ) : (
                <Moon size={20} color={colors.accent} />
              )}
            </Pressable>
            <Pressable
              onPress={() => router.push('/profile/settings')}
              style={styles.iconBtn}
              accessibilityLabel="Settings"
            >
              <Settings size={20} color={colors.accent} />
            </Pressable>
          </View>
        </View>

        {/* Member Summary */}
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Text style={styles.avatarText}>{user.avatarInitials}</Text>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={styles.nameBadgeRow}>
              <Text style={[styles.name, { color: colors.textPrimary }]}>{user.name}</Text>
              <View style={[styles.memberPill, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.memberPillText, { color: colors.accent }]}>{t.profile.member}</Text>
              </View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.profile.workouts}</Text>
                <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                  {completedWorkouts.length}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.profile.streak}</Text>
                <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                  {streakWeeks}w
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.profile.checkIns}</Text>
                <Text style={[styles.statVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                  {checkIns.length}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Last 12 Weeks Bar Chart (image6) */}
        <GlassCard style={styles.chartCard}>
          <View style={styles.chartHead}>
            <Text style={[styles.chartSummary, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {thisWeek?.displayValue}{' '}
              <Text style={[styles.chartSummarySub, { color: colors.textSecondary }]}>
                {t.profile.thisWeek}
              </Text>
            </Text>
            <Text style={[styles.last12, { color: colors.accent }]}>{t.profile.last12}</Text>
          </View>

          <WeeklyBarChart
            bars={bars}
            height={168}
            unitSuffix={barMetric === 'duration' ? 'h' : ''}
          />

          <View style={styles.metricPills}>
            {([
              { id: 'duration', label: t.profile.duration },
              { id: 'volume', label: t.profile.volume },
              { id: 'reps', label: t.profile.reps },
            ] as const).map((m) => {
              const active = barMetric === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    hapticSelection();
                    setBarMetric(m.id);
                  }}
                  style={[
                    styles.metricPill,
                    {
                      backgroundColor: active ? colors.accent : colors.tertiarySurface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.metricPillText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GlassCard>

        {/* 2x2 Dashboard Tile Grid (flex rows instead of fragile 48.4%) */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t.profile.dashboard}</Text>
        <View style={styles.tileGrid}>
          <View style={styles.tileRow}>
            {tiles.slice(0, 2).map((item) => (
              <Pressable
                key={item.route}
                onPress={() => router.push(item.route)}
                style={[styles.tile, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {item.icon}
                <Text style={[styles.tileText, { color: colors.textPrimary }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.tileRow}>
            {tiles.slice(2, 4).map((item) => (
              <Pressable
                key={item.route}
                onPress={() => router.push(item.route)}
                style={[styles.tile, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {item.icon}
                <Text style={[styles.tileText, { color: colors.textPrimary }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Chronological Workout Feed */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{t.profile.workouts}</Text>
        <View style={styles.feed}>
          {sortedWorkouts.slice(0, 8).map((w) => (
            <Pressable
              key={w.id}
              onPress={() =>
                router.push({ pathname: '/workout-detail/[id]', params: { id: w.id } })
              }
            >
              <GlassCard style={styles.wkCard}>
                <View style={styles.wkTop}>
                  <View style={[styles.miniAvatar, { backgroundColor: colors.accentSoft }]}>
                    <Text style={[styles.miniAvatarText, { color: colors.accent }]}>
                      {user.avatarInitials}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.wkHandle, { color: colors.textPrimary }]}>
                      {user.username}
                    </Text>
                    <Text style={[styles.wkDate, { color: colors.textSecondary }]}>
                      {formatRelativeDay(w.completedAt, language)}
                    </Text>
                  </View>
                  {w.newPRCount > 0 && (
                    <View style={[styles.prBadge, { backgroundColor: colors.goldSoft }]}>
                      <Trophy size={12} color={colors.gold} />
                      <Text style={[styles.prText, TYPOGRAPHY.tabularNums, { color: colors.gold }]}>
                        {w.newPRCount} PR
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={[styles.wkTitle, { color: colors.textPrimary }]}>{w.name}</Text>
                {w.notes ? (
                  <Text style={[styles.wkNote, { color: colors.textSecondary }]} numberOfLines={2}>
                    {w.notes}
                  </Text>
                ) : null}

                <View style={styles.wkStats}>
                  <View style={styles.wkStat}>
                    <Text style={[styles.wkStatLbl, { color: colors.textTertiary }]}>{t.active.duration}</Text>
                    <Text style={[styles.wkStatVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                      {formatDuration(w.durationSeconds, language)}
                    </Text>
                  </View>
                  <View style={styles.wkStat}>
                    <Text style={[styles.wkStatLbl, { color: colors.textTertiary }]}>{t.active.volume}</Text>
                    <Text style={[styles.wkStatVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                      {formatVolume(w.totalVolumeKg, unit)}
                    </Text>
                  </View>
                  <View style={styles.wkStat}>
                    <Text style={[styles.wkStatLbl, { color: colors.textTertiary }]}>{t.active.sets}</Text>
                    <Text style={[styles.wkStatVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                      {w.completedSetsCount}
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editText: { fontSize: 14, fontWeight: '600' },
  handle: { fontSize: 16, fontWeight: '700' },
  topIcons: { flexDirection: 'row', gap: 6 },
  iconBtn: { padding: 6 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 2 },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  nameBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 20, fontWeight: '800' },
  memberPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADII.full },
  memberPillText: { fontSize: 11, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 20 },
  statItem: { gap: 1 },
  statLabel: { fontSize: 11, fontWeight: '500' },
  statVal: { fontSize: 16, fontWeight: '700' },
  chartCard: { gap: 10 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  chartSummary: { fontSize: 15, fontWeight: '700' },
  chartSummarySub: { fontSize: 13, fontWeight: '400' },
  last12: { fontSize: 13, fontWeight: '600' },
  metricPills: { flexDirection: 'row', gap: 8 },
  metricPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: RADII.full },
  metricPillText: { fontSize: 13, fontWeight: '600' },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginTop: 2 },
  tileGrid: { gap: 10 },
  tileRow: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 14,
    borderRadius: RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tileText: { fontSize: 15, fontWeight: '600' },
  feed: { gap: 10 },
  wkCard: { gap: 8 },
  wkTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  miniAvatarText: { fontSize: 12, fontWeight: '700' },
  wkHandle: { fontSize: 13, fontWeight: '700' },
  wkDate: { fontSize: 11 },
  prBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADII.full },
  prText: { fontSize: 11, fontWeight: '700' },
  wkTitle: { fontSize: 16, fontWeight: '700' },
  wkNote: { fontSize: 13, lineHeight: 18 },
  wkStats: { flexDirection: 'row', gap: 24, marginTop: 2 },
  wkStat: { gap: 1 },
  wkStatLbl: { fontSize: 11 },
  wkStatVal: { fontSize: 14, fontWeight: '700' },
});
