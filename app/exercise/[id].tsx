import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  ChevronDown,
  Info,
  MoreHorizontal,
  Share2,
  Trophy,
} from 'lucide-react-native';
import { Platform } from 'react-native';
import { getExerciseById } from '@/data/exercises';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { SPRING_SNAPPY } from '@/theme/motion';
import {
  ChartTimeframe,
  computeExercisePRs,
  computeExerciseSeries,
  ExerciseMetric,
  SeriesPoint,
} from '@/utils/calculations';
import { formatShortDate, formatWeightCompact } from '@/utils/formatters';
import { ExerciseVisual } from '@/components/exercise/ExerciseVisual';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { GlassCard } from '@/components/ui/GlassCard';
import { ActionSheetModal } from '@/components/ui/ActionSheetModal';
import { InfoDialogModal } from '@/components/ui/InfoDialogModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticSelection } from '@/utils/haptics';

type DetailTab = 'Summary' | 'History' | 'How to';
const TABS: DetailTab[] = ['Summary', 'History', 'How to'];

const METRICS: { id: ExerciseMetric; label: string }[] = [
  { id: 'heaviest_weight', label: 'Heaviest Weight' },
  { id: 'est_1rm', label: 'Est. 1RM' },
  { id: 'most_reps', label: 'Most Reps (Set)' },
  { id: 'session_volume', label: 'Session Volume' },
];

const TIMEFRAMES: ChartTimeframe[] = ['3M', '6M', 'Year', 'All'];

export default function ExerciseDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width: winWidth } = useWindowDimensions();
  const { colors } = useTheme();
  const { t, language, muscleLabel, fmt } = useTranslation();
  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const customExercises = useAppStore((s) => s.customExercises);
  const unit = useAppStore((s) => s.settings.weightUnit);

  const pageWidth = Platform.OS === 'web' ? Math.min(winWidth, 430) : winWidth;
  const prCardWidth = Math.max(240, pageWidth - 62);

  const exercise =
    getExerciseById(id ?? 'chin_up', customExercises) ??
    getExerciseById('chin_up', customExercises)!;
  const isDuration = exercise.trackingType === 'duration';

  const pagerRef = useRef<ScrollView>(null);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [metric, setMetric] = useState<ExerciseMetric>(
    exercise.isBodyweight ? 'most_reps' : 'heaviest_weight'
  );
  const [timeframe, setTimeframe] = useState<ChartTimeframe>('Year');
  const [tfMenuOpen, setTfMenuOpen] = useState(false);
  const [equipHelpOpen, setEquipHelpOpen] = useState(false);
  const [scrubbedPoint, setScrubbedPoint] = useState<SeriesPoint | null>(null);

  const indicatorX = useSharedValue(0);
  const tabWidth = pageWidth / TABS.length;

  useEffect(() => {
    indicatorX.value = withSpring(activeTabIdx * tabWidth, SPRING_SNAPPY);
  }, [activeTabIdx, tabWidth, indicatorX]);

  useEffect(() => {
    setScrubbedPoint(null);
  }, [metric, timeframe, exercise.id]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const currentYear = new Date().getFullYear();

  const series = useMemo(
    () =>
      computeExerciseSeries(
        exercise.id,
        completedWorkouts,
        metric,
        timeframe,
        unit,
        language,
        isDuration
      ),
    [exercise.id, completedWorkouts, metric, timeframe, unit, language, isDuration]
  );

  const allTimePRs = useMemo(
    () =>
      computeExercisePRs(
        exercise.id,
        completedWorkouts,
        unit,
        exercise.isBodyweight,
        undefined,
        isDuration
      ),
    [exercise.id, completedWorkouts, unit, exercise.isBodyweight, isDuration]
  );

  const yearPRs = useMemo(
    () =>
      computeExercisePRs(
        exercise.id,
        completedWorkouts,
        unit,
        exercise.isBodyweight,
        currentYear,
        isDuration
      ),
    [exercise.id, completedWorkouts, unit, exercise.isBodyweight, currentYear, isDuration]
  );

  const historySessions = useMemo(
    () =>
      [...completedWorkouts]
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
        .map((w) => ({
          workout: w,
          entry: w.exercises.find((e) => e.exerciseId === exercise.id),
        }))
        .filter((x) => Boolean(x.entry)),
    [completedWorkouts, exercise.id]
  );

  const latestPoint = series[series.length - 1];
  const peakPoint = series.reduce(
    (best, cur) => (cur.value > (best?.value ?? -1) ? cur : best),
    latestPoint
  );
  const displayedPoint = scrubbedPoint ?? peakPoint;

  const handleSelectTab = (idx: number) => {
    hapticSelection();
    setActiveTabIdx(idx);
    (pagerRef.current as unknown as {
      scrollTo?: (opts: { x: number; animated: boolean }) => void;
    })?.scrollTo?.({ x: idx * pageWidth, animated: true });
  };

  const handlePagerMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    if (idx >= 0 && idx < TABS.length) setActiveTabIdx(idx);
  };

  const tabLabels = [t.exerciseDetail.summary, t.exerciseDetail.history, t.exerciseDetail.howTo];
  const metricLabels: Record<ExerciseMetric, string> = {
    heaviest_weight: t.exerciseDetail.heaviestWeight,
    est_1rm: t.exerciseDetail.est1rm,
    most_reps: t.exerciseDetail.mostReps,
    session_volume: t.exerciseDetail.sessionVolume,
  };

  const prCards = [
    { key: 'all', title: t.exerciseDetail.allTime, subtitle: t.exerciseDetail.lifetimeSub, prs: allTimePRs },
    { key: 'year', title: String(currentYear), subtitle: fmt(t.exerciseDetail.yearSub, { y: currentYear }), prs: yearPRs },
  ];

  const equipTip =
    exercise.equipment === 'Barbell'
      ? t.exerciseDetail.barbellTip
      : exercise.equipment === 'Dumbbell'
      ? t.exerciseDetail.dumbbellTip
      : exercise.equipment === 'Bodyweight'
      ? t.exerciseDetail.bodyweightTip
      : fmt(t.exerciseDetail.machineTip, { eq: exercise.equipment.toLowerCase() });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          {exercise.name}
        </Text>
        <View style={styles.topRight}>
          <Pressable
            onPress={() =>
              Share.share({ message: `${exercise.name} on Nexusgym` }).catch(() => {})
            }
            style={styles.iconBtn}
          >
            <Share2 size={19} color={colors.textPrimary} />
          </Pressable>
          <Pressable onPress={() => setTfMenuOpen(true)} style={styles.iconBtn}>
            <MoreHorizontal size={20} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* Gliding Underline Tab Header */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
        {TABS.map((t, idx) => {
          const active = activeTabIdx === idx;
          return (
            <Pressable
              key={t}
              onPress={() => handleSelectTab(idx)}
              style={styles.tabBtn}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: active ? colors.accent : colors.textSecondary },
                ]}
              >
                {tabLabels[idx]}
              </Text>
            </Pressable>
          );
        })}
        <Animated.View
          style={[
            styles.tabUnderline,
            { width: tabWidth, backgroundColor: colors.accent },
            indicatorStyle,
          ]}
        />
      </View>

      {/* Horizontal Swipeable Tab Pager */}
      <ScrollView
        ref={pagerRef as never}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handlePagerMomentumEnd}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {/* Page 1: Summary */}
        <ScrollView
          style={{ width: pageWidth }}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroCard}>
            <ExerciseVisual
              exercise={exercise}
              size="hero"
              playing={playing && activeTabIdx === 0}
              showPlayToggle
              onTogglePlay={() => setPlaying((v) => !v)}
            />
          </View>

          <View style={styles.titleBlock}>
            <Text style={[styles.exTitle, { color: colors.textPrimary }]}>{exercise.name}</Text>
            <Text style={[styles.muscleLine, { color: colors.textSecondary }]}>
              {t.exerciseDetail.primary}:{' '}
              <Text style={{ color: colors.musclePrimary, fontWeight: '600' }}>
                {exercise.primaryMuscles.map(muscleLabel).join(', ')}
              </Text>
            </Text>
            {exercise.secondaryMuscles.length > 0 && (
              <Text style={[styles.muscleLine, { color: colors.textSecondary }]}>
                {t.exerciseDetail.secondary}:{' '}
                <Text style={{ color: colors.muscleSecondary, fontWeight: '600' }}>
                  {exercise.secondaryMuscles.map(muscleLabel).join(', ')}
                </Text>
              </Text>
            )}
          </View>

          <AnimatedPressable
            haptic="selection"
            pressScale={0.985}
            onPress={() => setEquipHelpOpen(true)}
            style={[
              styles.infoRow,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Info size={16} color={colors.accent} />
            <Text style={[styles.infoRowText, { color: colors.textPrimary }]}>
              {fmt(t.exerciseDetail.howToLog, { eq: exercise.equipment.toLowerCase() })}
            </Text>
          </AnimatedPressable>

          {/* Chart Card with interactive scrubber */}
          <GlassCard style={styles.chartCard}>
            <View style={styles.chartHead}>
              <View style={styles.peakRow}>
                <Text style={[styles.peakVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                  {displayedPoint?.detailLabel ?? 'No data'}
                </Text>
                {displayedPoint && (
                  <Text style={[styles.peakDate, { color: colors.accent }]}>
                    {formatShortDate(displayedPoint.dateIso)}
                  </Text>
                )}
              </View>
              <AnimatedPressable
                haptic="selection"
                onPress={() => setTfMenuOpen(true)}
                style={styles.tfBtn}
              >
                <Text style={[styles.tfText, { color: colors.accent }]}>{timeframe}</Text>
                <ChevronDown size={15} color={colors.accent} />
              </AnimatedPressable>
            </View>

            <ProgressLineChart
              points={series}
              height={186}
              showArea={false}
              onSelectPoint={(pt) => setScrubbedPoint(pt)}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.metricRow}
            >
              {METRICS.map((m) => {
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
                        styles.metricPillText,
                        { color: active ? '#FFFFFF' : colors.textPrimary },
                      ]}
                    >
                      {metricLabels[m.id]}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </ScrollView>
          </GlassCard>

          {/* Horizontal Snap PR Carousel (All time / 2026) */}
          <View style={styles.prSection}>
            <View style={styles.prHeader}>
              <Trophy size={16} color={colors.gold} />
              <Text style={[styles.prTitle, { color: colors.textPrimary }]}>
                {t.exerciseDetail.personalRecords}
              </Text>
            </View>
            <ScrollView
              horizontal
              snapToInterval={prCardWidth + 12}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.prCarousel}
            >
              {prCards.map((card) => (
                <GlassCard
                  key={card.key}
                  style={[styles.prSnapCard, { width: prCardWidth }]}
                >
                  <View style={styles.prCardHead}>
                    <Text style={[styles.prCardTitle, { color: colors.textPrimary }]}>
                      {card.title}
                    </Text>
                    <Text style={[styles.prCardSub, { color: colors.textSecondary }]}>
                      {card.subtitle}
                    </Text>
                  </View>
                  {card.prs.length === 0 ? (
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                      Complete a working set to record your first PR.
                    </Text>
                  ) : (
                    card.prs.map((pr, i) => (
                      <View
                        key={pr.type}
                        style={[
                          styles.prRow,
                          i > 0 && {
                            borderTopWidth: StyleSheet.hairlineWidth,
                            borderTopColor: colors.border,
                          },
                        ]}
                      >
                        <Text style={[styles.prLabel, { color: colors.textSecondary }]}>
                          {pr.label}
                        </Text>
                        <View style={styles.prRight}>
                          <Text
                            style={[styles.prVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}
                          >
                            {pr.displayValue}
                          </Text>
                          <Text style={[styles.prDate, { color: colors.textTertiary }]}>
                            {formatShortDate(pr.dateIso)}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </GlassCard>
              ))}
            </ScrollView>
          </View>
        </ScrollView>

        {/* Page 2: History */}
        <ScrollView
          style={{ width: pageWidth }}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {historySessions.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary, textAlign: 'center' }]}>
              No logged sessions for this exercise yet.
            </Text>
          ) : (
            historySessions.map(({ workout, entry }) => (
              <GlassCard key={workout.id} style={styles.histCard}>
                <View style={styles.histHead}>
                  <Text style={[styles.histTitle, { color: colors.textPrimary }]}>
                    {workout.name}
                  </Text>
                  <Text style={[styles.histDate, { color: colors.textSecondary }]}>
                    {formatShortDate(workout.completedAt)}
                  </Text>
                </View>
                {entry!.sets
                  .filter((s) => s.completed)
                  .map((s, idx) => (
                    <View key={s.id} style={styles.histSetRow}>
                      <Text
                        style={[styles.histSetIdx, TYPOGRAPHY.tabularNums, { color: colors.textTertiary }]}
                      >
                        {s.setType === 'W' ? 'W' : idx + 1}
                      </Text>
                      <Text
                        style={[styles.histSetVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}
                      >
                        {s.weight > 0
                          ? `${formatWeightCompact(s.weight, unit)} × ${s.reps} reps`
                          : `${s.reps} reps`}
                      </Text>
                    </View>
                  ))}
              </GlassCard>
            ))
          )}
        </ScrollView>

        {/* Page 3: How to */}
        <ScrollView
          style={{ width: pageWidth }}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroCard}>
            <ExerciseVisual
              exercise={exercise}
              size="hero"
              playing={playing && activeTabIdx === 2}
              showPlayToggle
              onTogglePlay={() => setPlaying((v) => !v)}
            />
          </View>

          <GlassCard style={styles.howToCard}>
            <Text style={[styles.prTitle, { color: colors.textPrimary }]}>Form Cues</Text>
            {exercise.instructions.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={[styles.stepNum, { backgroundColor: colors.accentSoft }]}>
                  <Text style={[styles.stepNumText, TYPOGRAPHY.tabularNums, { color: colors.accent }]}>
                    {i + 1}
                  </Text>
                </View>
                <Text style={[styles.stepText, { color: colors.textPrimary }]}>{step}</Text>
              </View>
            ))}
            <View style={[styles.metaStrip, { borderTopColor: colors.border }]}>
              <Text style={[styles.metaItem, { color: colors.textSecondary }]}>
                Equipment:{' '}
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                  {exercise.equipment}
                </Text>
              </Text>
              <Text style={[styles.metaItem, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                Default Rest:{' '}
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                  {exercise.defaultRestSeconds}s
                </Text>
              </Text>
            </View>
          </GlassCard>
        </ScrollView>
      </ScrollView>

      <ActionSheetModal
        visible={tfMenuOpen}
        title="Chart Timeframe"
        onClose={() => setTfMenuOpen(false)}
        actions={TIMEFRAMES.map((tf) => ({
          label: tf,
          onPress: () => setTimeframe(tf),
        }))}
      />

      <InfoDialogModal
        visible={equipHelpOpen}
        icon={<Info size={24} color={colors.accent} />}
        title={`Logging ${exercise.equipment} Exercises`}
        message={equipTip}
        onClose={() => setEquipHelpOpen(false)}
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
  iconBtn: { padding: 6 },
  topTitle: { flex: 1, fontSize: 17, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8 },
  topRight: { flexDirection: 'row', alignItems: 'center' },
  tabRow: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, position: 'relative' },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabText: { fontSize: 14, fontWeight: '700' },
  tabUnderline: { position: 'absolute', bottom: 0, left: 0, height: 2.5, borderRadius: 2 },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  heroCard: { overflow: 'hidden' },
  titleBlock: { gap: 3, paddingHorizontal: 2 },
  exTitle: { fontSize: 22, fontWeight: '800' },
  muscleLine: { fontSize: 14 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
  },
  infoRowText: { fontSize: 13, fontWeight: '600' },
  chartCard: { gap: 12 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  peakRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  peakVal: { fontSize: 18, fontWeight: '800' },
  peakDate: { fontSize: 14, fontWeight: '600' },
  tfBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tfText: { fontSize: 14, fontWeight: '600' },
  metricRow: { gap: 8 },
  metricPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.full },
  metricPillText: { fontSize: 13, fontWeight: '600' },
  prSection: { gap: 8 },
  prHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  prTitle: { fontSize: 16, fontWeight: '700' },
  prCarousel: { gap: 12, paddingRight: 16 },
  prSnapCard: { gap: 6 },
  prCardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 },
  prCardTitle: { fontSize: 16, fontWeight: '800' },
  prCardSub: { fontSize: 12 },
  prRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  prLabel: { fontSize: 14, fontWeight: '500' },
  prRight: { alignItems: 'flex-end' },
  prVal: { fontSize: 15, fontWeight: '700' },
  prDate: { fontSize: 11 },
  emptyText: { fontSize: 13, paddingVertical: 6 },
  histCard: { gap: 6 },
  histHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  histTitle: { fontSize: 15, fontWeight: '700' },
  histDate: { fontSize: 12 },
  histSetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 3 },
  histSetIdx: { width: 22, fontSize: 13, fontWeight: '700' },
  histSetVal: { fontSize: 14, fontWeight: '600' },
  howToCard: { gap: 14 },
  stepRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNum: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontSize: 12, fontWeight: '700' },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20 },
  metaStrip: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, gap: 4 },
  metaItem: { fontSize: 13 },
});
