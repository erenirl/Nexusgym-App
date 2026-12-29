import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { formatRestLabel } from '@/utils/formatters';
import { RestTimerWheelSheet } from '@/components/workout/RestTimerWheelSheet';
import { hapticSelection } from '@/utils/haptics';

export default function WorkoutSettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t, language } = useTranslation();

  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const [restSheetOpen, setRestSheetOpen] = useState(false);

  const toggle = (
    key: 'keepAwakeDuringWorkout' | 'rpeTracking' | 'inlineTimerEnabled' | 'livePRNotifications',
    val: boolean
  ) => {
    hapticSelection();
    updateSettings({ [key]: val });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
          {t.workoutSettings.title}
        </Text>
        <Pressable onPress={() => router.back()} style={styles.doneBtn}>
          <Text style={[styles.doneText, { color: colors.accent }]}>{t.common.done}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Default Rest Timer Row */}
        <Pressable
          onPress={() => setRestSheetOpen(true)}
          style={[styles.linkRow, { borderBottomColor: colors.border }]}
        >
          <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
            {t.workoutSettings.defaultRest}
          </Text>
          <View style={styles.linkRight}>
            <Text style={[styles.linkVal, { color: colors.textSecondary }]}>
              {formatRestLabel(settings.defaultRestSeconds, language)}
            </Text>
            <ChevronRight size={18} color={colors.textTertiary} />
          </View>
        </Pressable>

        {/* Keep Awake */}
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              {t.workoutSettings.keepAwake}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {t.workoutSettings.keepAwakeSub}
            </Text>
          </View>
          <Switch
            value={settings.keepAwakeDuringWorkout}
            onValueChange={(v) => toggle('keepAwakeDuringWorkout', v)}
            trackColor={{ false: colors.secondarySurface, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* RPE Tracking (default OFF) */}
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              {t.workoutSettings.rpeTracking}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {t.workoutSettings.rpeTrackingSub}
            </Text>
          </View>
          <Switch
            value={settings.rpeTracking}
            onValueChange={(v) => toggle('rpeTracking', v)}
            trackColor={{ false: colors.secondarySurface, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Inline Timer */}
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              {t.workoutSettings.inlineTimer}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {t.workoutSettings.inlineTimerSub}
            </Text>
          </View>
          <Switch
            value={settings.inlineTimerEnabled}
            onValueChange={(v) => toggle('inlineTimerEnabled', v)}
            trackColor={{ false: colors.secondarySurface, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Live PR Notification */}
        <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
          <View style={styles.switchMeta}>
            <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>
              {t.workoutSettings.livePR}
            </Text>
            <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
              {t.workoutSettings.livePRSub}
            </Text>
          </View>
          <Switch
            value={settings.livePRNotifications}
            onValueChange={(v) => toggle('livePRNotifications', v)}
            trackColor={{ false: colors.secondarySurface, true: colors.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
      </ScrollView>

      <RestTimerWheelSheet
        visible={restSheetOpen}
        exerciseName={t.workoutSettings.defaultRest}
        currentSeconds={settings.defaultRestSeconds}
        onConfirm={(sec) => updateSettings({ defaultRestSeconds: sec })}
        onClose={() => setRestSheetOpen(false)}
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
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { padding: 6 },
  topTitle: { fontSize: 17, fontWeight: '700' },
  doneBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  doneText: { fontSize: 16, fontWeight: '600' },
  scroll: { paddingBottom: 40 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkVal: { fontSize: 15 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  switchMeta: { flex: 1, gap: 4 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  rowSub: { fontSize: 13, lineHeight: 18 },
});
