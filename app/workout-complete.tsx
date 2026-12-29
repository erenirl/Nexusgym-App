import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Copy, Palette, PartyPopper, Share2, Trophy } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseLookup } from '@/data/exercises';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import {
  computeRolling7Days,
  getTrainedMusclesForExercises,
} from '@/utils/calculations';
import { formatDuration, formatVolume, ordinal } from '@/utils/formatters';
import { MuscleBodyMap } from '@/components/body/MuscleBodyMap';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

export default function WorkoutCompleteScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const { t, language, fmt } = useTranslation();

  const completedWorkouts = useAppStore((s) => s.completedWorkouts);
  const lastFinishedWorkoutId = useAppStore((s) => s.lastFinishedWorkoutId);
  const customExercises = useAppStore((s) => s.customExercises);
  const user = useAppStore((s) => s.user);
  const unit = useAppStore((s) => s.settings.weightUnit);

  const [cardIndex, setCardIndex] = useState(0);
  const [darkCard, setDarkCard] = useState(isDark);
  const [copiedToast, setCopiedToast] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const exerciseLookup = useMemo(
    () => getExerciseLookup(customExercises),
    [customExercises]
  );

  const workout = useMemo(() => {
    const targetId = params.id || lastFinishedWorkoutId;
    return (
      completedWorkouts.find((w) => w.id === targetId) ||
      completedWorkouts[completedWorkouts.length - 1]
    );
  }, [completedWorkouts, params.id, lastFinishedWorkoutId]);

  const trained = useMemo(
    () =>
      workout
        ? getTrainedMusclesForExercises(workout.exercises, exerciseLookup, true)
        : { primary: [], secondary: [] },
    [workout, exerciseLookup]
  );

  const rolling7 = useMemo(
    () => computeRolling7Days(completedWorkouts, t.weekdaysLetter),
    [completedWorkouts, t.weekdaysLetter]
  );

  const cardWidth = Math.min(340, (Platform.OS === 'web' ? Math.min(width, 430) : width) - 48);
  const cardBg = darkCard ? '#1C1C1E' : '#FFFFFF';
  const cardText = darkCard ? '#FFFFFF' : '#000000';
  const cardSub = darkCard ? '#8E8E93' : '#6C6C70';
  const cardBorder = darkCard ? 'rgba(255,255,255,0.12)' : 'rgba(60,60,67,0.10)';

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + 16));
    setCardIndex(Math.max(0, Math.min(2, idx)));
  };

  const summaryText = workout
    ? `${workout.name} — ${formatDuration(workout.durationSeconds)} · ${formatVolume(
        workout.totalVolumeKg,
        unit
      )} · ${workout.completedSetsCount} sets on Nexusgym`
    : 'Completed a workout on Nexusgym!';

  const handleShare = async () => {
    hapticLight();
    try {
      await Share.share({ message: summaryText });
    } catch {
      // Ignore cancel
    }
  };

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(summaryText);
    } catch {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(summaryText);
        }
      } catch {
        // Ignore clipboard denial
      }
    }
    hapticSuccess();
    setCopiedToast(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedToast(false), 1800);
  };

  if (!workout) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View style={styles.center}>
          <Pressable
            onPress={() => router.replace('/(tabs)')}
            style={[styles.doneBtn, { backgroundColor: colors.accent, paddingHorizontal: 32 }]}
          >
            <Text style={styles.doneText}>{t.common.done}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <PartyPopper size={28} color={colors.gold} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t.routine.niceWork}</Text>
        <Text style={[styles.sub, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
          {fmt(t.routine.nthWorkout, { n: ordinal(completedWorkouts.length, language) })}
        </Text>
      </View>

      {/* 3-Card Swipeable Share Carousel (image2) */}
      <View style={styles.carouselWrap}>
        <ScrollView
          horizontal
          pagingEnabled={false}
          snapToInterval={cardWidth + 16}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: (width - cardWidth) / 2,
            gap: 16,
          }}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {/* Card 1: Muscle Map + 7-day rolling check streak */}
          <View
            style={[
              styles.shareCard,
              { width: cardWidth, backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <MuscleBodyMap
              mode="target"
              size="card"
              primaryMuscles={trained.primary}
              secondaryMuscles={trained.secondary}
              targetColor="accent"
              overrideSurface={darkCard ? 'dark' : 'light'}
            />

            <View style={styles.weekRow}>
              {rolling7.days.map((d, i) => (
                <View key={i} style={styles.weekCol}>
                  <Text style={[styles.weekLetter, { color: cardSub }]}>{d.letter}</Text>
                  <View
                    style={[
                      styles.weekCircle,
                      {
                        backgroundColor: d.completed
                          ? colors.accent
                          : darkCard
                          ? '#2C2C2E'
                          : '#E5E5EA',
                      },
                    ]}
                  >
                    {d.completed && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              ))}
            </View>

            <Text style={[styles.streakCaption, TYPOGRAPHY.tabularNums, { color: cardSub }]}>
              You worked out{' '}
              <Text style={{ fontWeight: '800', color: cardText }}>
                {rolling7.count} {rolling7.count === 1 ? 'time' : 'times'}
              </Text>{' '}
              in the last 7 days
            </Text>

            <View style={styles.brandFooter}>
              <Text style={[styles.brandLogo, { color: cardText }]}>NEXUSGYM</Text>
              <Text style={[styles.brandHandle, { color: cardSub }]}>@{user.username}</Text>
            </View>
          </View>

          {/* Card 2: Title + Muscle Map + Duration/Volume/Sets */}
          <View
            style={[
              styles.shareCard,
              { width: cardWidth, backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <Text style={[styles.cardWorkoutTitle, { color: cardText }]}>{workout.name}</Text>
            <MuscleBodyMap
              mode="target"
              size="card"
              primaryMuscles={trained.primary}
              secondaryMuscles={trained.secondary}
              targetColor="accent"
              overrideSurface={darkCard ? 'dark' : 'light'}
            />
            <View style={styles.metricsRow}>
              <View style={styles.metricCol}>
                <Text style={[styles.metricLbl, { color: cardSub }]}>Duration</Text>
                <Text style={[styles.metricVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                  {formatDuration(workout.durationSeconds)}
                </Text>
              </View>
              <View style={styles.metricCol}>
                <Text style={[styles.metricLbl, { color: cardSub }]}>Volume</Text>
                <Text style={[styles.metricVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                  {formatVolume(workout.totalVolumeKg, unit)}
                </Text>
              </View>
              <View style={styles.metricCol}>
                <Text style={[styles.metricLbl, { color: cardSub }]}>Sets</Text>
                <Text style={[styles.metricVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                  {workout.completedSetsCount}
                </Text>
              </View>
            </View>
            <View style={styles.brandFooter}>
              <Text style={[styles.brandLogo, { color: cardText }]}>NEXUSGYM</Text>
              <Text style={[styles.brandHandle, { color: cardSub }]}>@{user.username}</Text>
            </View>
          </View>

          {/* Card 3: Clean Typographic Summary */}
          <View
            style={[
              styles.shareCard,
              {
                width: cardWidth,
                backgroundColor: cardBg,
                borderColor: cardBorder,
                justifyContent: 'space-between',
              },
            ]}
          >
            <Text style={[styles.cardWorkoutTitle, { color: cardText, alignSelf: 'flex-start' }]}>
              {workout.name}
            </Text>

            <View style={styles.typeGrid}>
              <View style={styles.typeItem}>
                <Text style={[styles.typeVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                  {formatDuration(workout.durationSeconds)}
                </Text>
                <Text style={[styles.typeLbl, { color: cardSub }]}>Duration</Text>
              </View>
              <View style={styles.typeItem}>
                <Text style={[styles.typeVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                  {formatVolume(workout.totalVolumeKg, unit)}
                </Text>
                <Text style={[styles.typeLbl, { color: cardSub }]}>Volume</Text>
              </View>
              <View style={styles.typeItem}>
                <Text style={[styles.typeVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                  {workout.exercises.length}
                </Text>
                <Text style={[styles.typeLbl, { color: cardSub }]}>Exercises</Text>
              </View>
              <View style={styles.typeItem}>
                <View style={styles.prRow}>
                  <Text style={[styles.typeVal, TYPOGRAPHY.tabularNums, { color: cardText }]}>
                    {workout.newPRCount}
                  </Text>
                  <Trophy size={18} color={colors.gold} />
                </View>
                <Text style={[styles.typeLbl, { color: cardSub }]}>Records</Text>
              </View>
            </View>

            <View style={styles.brandFooter}>
              <Text style={[styles.brandLogo, { color: cardText }]}>NEXUSGYM</Text>
              <Text style={[styles.brandHandle, { color: cardSub }]}>@{user.username}</Text>
            </View>
          </View>
        </ScrollView>

        {/* Page Indicator Dots */}
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  width: cardIndex === i ? 18 : 6,
                  backgroundColor: cardIndex === i ? colors.accent : colors.secondarySurface,
                },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Share Action Row */}
      <View style={styles.actionsWrap}>
        <Text style={[styles.shareHeading, { color: colors.textSecondary }]}>
          {copiedToast ? t.routine.copied : t.routine.shareTag}
        </Text>
        <View style={styles.shareIcons}>
          <Pressable
            onPress={() => setDarkCard((v) => !v)}
            style={styles.shareIconCol}
          >
            <View style={[styles.shareCircle, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Palette size={20} color={colors.textPrimary} />
            </View>
            <Text style={[styles.shareLbl, { color: colors.textSecondary }]}>Card Style</Text>
          </Pressable>

          <Pressable onPress={handleShare} style={styles.shareIconCol}>
            <View style={[styles.shareCircle, { backgroundColor: colors.accent }]}>
              <Share2 size={20} color="#FFFFFF" />
            </View>
            <Text style={[styles.shareLbl, { color: colors.textSecondary }]}>Share</Text>
          </Pressable>

          <Pressable onPress={handleCopy} style={styles.shareIconCol}>
            <View style={[styles.shareCircle, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Copy size={20} color={colors.textPrimary} />
            </View>
            <Text style={[styles.shareLbl, { color: colors.textSecondary }]}>Copy Text</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.replace('/(tabs)')}
          style={[styles.doneBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.doneText}>{t.common.done}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, justifyContent: 'space-between', paddingVertical: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', gap: 4, paddingTop: 10 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  sub: { fontSize: 14, fontWeight: '500' },
  carouselWrap: { gap: 14, marginVertical: 8 },
  shareCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    minHeight: 330,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  weekRow: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  weekCol: { alignItems: 'center', gap: 6 },
  weekLetter: { fontSize: 11, fontWeight: '600' },
  weekCircle: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  streakCaption: { fontSize: 12, textAlign: 'center' },
  brandFooter: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
  },
  brandLogo: { fontSize: 13, fontWeight: '900', letterSpacing: 1.5 },
  brandHandle: { fontSize: 12, fontWeight: '600' },
  cardWorkoutTitle: { fontSize: 20, fontWeight: '800' },
  metricsRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between' },
  metricCol: { alignItems: 'center', gap: 2 },
  metricLbl: { fontSize: 11 },
  metricVal: { fontSize: 15, fontWeight: '800' },
  typeGrid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', rowGap: 24 },
  typeItem: { width: '50%', gap: 2 },
  typeVal: { fontSize: 22, fontWeight: '800' },
  typeLbl: { fontSize: 12 },
  prRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  actionsWrap: { paddingHorizontal: 20, gap: 14 },
  shareHeading: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  shareIcons: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
  shareIconCol: { alignItems: 'center', gap: 6 },
  shareCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareLbl: { fontSize: 11, fontWeight: '600' },
  doneBtn: { paddingVertical: 15, borderRadius: RADII.input, alignItems: 'center' },
  doneText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
