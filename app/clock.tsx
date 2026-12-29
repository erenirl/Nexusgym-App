import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { formatStopwatchClock, formatTimerClock } from '@/utils/formatters';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticSelection, hapticSuccess } from '@/utils/haptics';

const RING_SIZE = 236;
const STROKE = 8;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const PRESETS = [30, 60, 90, 120, 180];

export default function ClockScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const restTimer = useAppStore((s) => s.restTimer);
  const startRestTimer = useAppStore((s) => s.startRestTimer);
  const adjustRestTimer = useAppStore((s) => s.adjustRestTimer);
  const stopRestTimer = useAppStore((s) => s.stopRestTimer);

  const stopwatch = useAppStore((s) => s.stopwatch);
  const startStopwatch = useAppStore((s) => s.startStopwatch);
  const pauseStopwatch = useAppStore((s) => s.pauseStopwatch);
  const resetStopwatch = useAppStore((s) => s.resetStopwatch);

  const [tab, setTab] = useState<'timer' | 'stopwatch'>('timer');
  const [selectedPreset, setSelectedPreset] = useState(60);
  const [timerRemaining, setTimerRemaining] = useState(selectedPreset);
  const [swDisplayMs, setSwDisplayMs] = useState(stopwatch.accumulatedMs);

  // Timer tick synced with store restTimer
  useEffect(() => {
    if (!restTimer.active || !restTimer.endTimeMs) {
      setTimerRemaining(selectedPreset);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((restTimer.endTimeMs! - Date.now()) / 1000));
      setTimerRemaining(rem);
      if (rem === 0) {
        hapticSuccess();
        stopRestTimer();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [restTimer.active, restTimer.endTimeMs, selectedPreset, stopRestTimer]);

  // Stopwatch tick synced with store stopwatch
  useEffect(() => {
    const update = () => {
      if (stopwatch.running && stopwatch.startedAtMs) {
        setSwDisplayMs(stopwatch.accumulatedMs + (Date.now() - stopwatch.startedAtMs));
      } else {
        setSwDisplayMs(stopwatch.accumulatedMs);
      }
    };
    update();
    if (!stopwatch.running) return;
    const id = setInterval(update, 200);
    return () => clearInterval(id);
  }, [stopwatch.running, stopwatch.startedAtMs, stopwatch.accumulatedMs]);

  const progress = restTimer.active
    ? restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, timerRemaining / restTimer.totalSeconds))
      : 0
    : 1;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const handleAdjust = (delta: number) => {
    hapticSelection();
    if (restTimer.active) {
      adjustRestTimer(delta);
    } else {
      const next = Math.max(15, Math.min(600, selectedPreset + delta));
      setSelectedPreset(next);
      setTimerRemaining(next);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>{t.clock.title}</Text>
        <Pressable
          onPress={() => router.push('/workout-settings')}
          style={styles.iconBtn}
          accessibilityLabel={t.workoutSettings.title}
        >
          <SlidersHorizontal size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Segmented Timer | Stopwatch */}
      <View style={[styles.segment, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {(['timer', 'stopwatch'] as const).map((key) => {
          const active = tab === key;
          return (
            <AnimatedPressable
              key={key}
              haptic="selection"
              pressScale={0.97}
              onPress={() => setTab(key)}
              style={[
                styles.segBtn,
                active && { backgroundColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  styles.segText,
                  { color: active ? '#FFFFFF' : colors.textPrimary },
                ]}
              >
                {key === 'timer' ? t.clock.timer : t.clock.stopwatch}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>

      {tab === 'timer' ? (
        <View style={styles.body}>
          <View style={styles.ringRow}>
            <AnimatedPressable
              haptic="selection"
              onPress={() => handleAdjust(-15)}
              style={styles.adjBtn}
            >
              <Text style={[styles.adjText, TYPOGRAPHY.tabularNums, { color: colors.accent }]}>
                -15s
              </Text>
            </AnimatedPressable>

            <View style={styles.ringWrap}>
              <Svg width={RING_SIZE} height={RING_SIZE} pointerEvents="none">
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RADIUS}
                  stroke={colors.secondarySurface}
                  strokeWidth={STROKE}
                  fill="none"
                />
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RADIUS}
                  stroke={colors.accent}
                  strokeWidth={STROKE}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
                />
              </Svg>
              <Text style={[styles.ringReadout, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                {formatTimerClock(timerRemaining)}
              </Text>
            </View>

            <AnimatedPressable
              haptic="selection"
              onPress={() => handleAdjust(15)}
              style={styles.adjBtn}
            >
              <Text style={[styles.adjText, TYPOGRAPHY.tabularNums, { color: colors.accent }]}>
                +15s
              </Text>
            </AnimatedPressable>
          </View>

          <View style={styles.presetsRow}>
            {PRESETS.map((p) => {
              const active = !restTimer.active && selectedPreset === p;
              return (
                <AnimatedPressable
                  key={p}
                  haptic="selection"
                  pressScale={0.94}
                  onPress={() => {
                    if (restTimer.active) stopRestTimer();
                    setSelectedPreset(p);
                    setTimerRemaining(p);
                  }}
                  style={[
                    styles.presetPill,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.card,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      TYPOGRAPHY.tabularNums,
                      { color: active ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {formatTimerClock(p)}
                  </Text>
                </AnimatedPressable>
              );
            })}
          </View>

          <View style={styles.footerBtns}>
            <AnimatedPressable
              haptic="light"
              onPress={() => {
                if (restTimer.active) stopRestTimer();
                else startRestTimer(selectedPreset, t.clock.timer);
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.primaryBtnText}>
                {restTimer.active ? t.common.reset : t.common.start}
              </Text>
            </AnimatedPressable>
          </View>
        </View>
      ) : (
        <View style={styles.body}>
          <View style={styles.swWrap}>
            <Text style={[styles.swReadout, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
              {formatStopwatchClock(swDisplayMs)}
            </Text>
          </View>

          <View style={styles.footerBtns}>
            <AnimatedPressable
              haptic="light"
              onPress={() => {
                if (stopwatch.running) pauseStopwatch();
                else startStopwatch();
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.primaryBtnText}>
                {stopwatch.running ? t.common.pause : t.common.start}
              </Text>
            </AnimatedPressable>
            {swDisplayMs > 0 && !stopwatch.running && (
              <AnimatedPressable
                haptic="selection"
                onPress={resetStopwatch}
                style={[styles.secBtn, { backgroundColor: colors.card }]}
              >
                <Text style={[styles.secBtnText, { color: colors.textPrimary }]}>
                  {t.common.reset}
                </Text>
              </AnimatedPressable>
            )}
          </View>
        </View>
      )}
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
  topTitle: { fontSize: 17, fontWeight: '700' },
  segment: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 8,
    padding: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segText: { fontSize: 15, fontWeight: '700', includeFontPadding: false },
  body: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 32,
    paddingBottom: 24,
  },
  ringRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  adjBtn: { paddingHorizontal: 8, paddingVertical: 14 },
  adjText: { fontSize: 16, fontWeight: '700' },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringReadout: {
    position: 'absolute',
    fontSize: 54,
    fontWeight: '400',
    letterSpacing: -1,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  presetPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetText: { fontSize: 13, fontWeight: '600' },
  swWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swReadout: {
    fontSize: 56,
    fontWeight: '400',
    letterSpacing: -0.5,
  },
  footerBtns: { gap: 10 },
  primaryBtn: {
    width: '100%',
    height: 50,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', includeFontPadding: false },
  secBtn: {
    width: '100%',
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secBtnText: { fontSize: 15, fontWeight: '600', includeFontPadding: false },
});
