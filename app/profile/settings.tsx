import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, LogOut, RotateCcw } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { ThemeMode, WeightUnit } from '@/types';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { GlassCard } from '@/components/ui/GlassCard';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { hapticSelection, hapticSuccess } from '@/utils/haptics';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, themeMode, setThemeMode } = useTheme();
  const user = useAppStore((s) => s.user);
  const settings = useAppStore((s) => s.settings);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const logout = useAppStore((s) => s.logout);

  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [savedMsg, setSavedMsg] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const handleSaveProfile = () => {
    updateProfile({ name: name.trim() || user.name, username: username.trim() || user.username });
    hapticSuccess();
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1800);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Settings</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Appearance */}
        <GlassCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Appearance</Text>
          <View style={[styles.segment, { backgroundColor: colors.tertiarySurface }]}>
            {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => {
              const active = themeMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    hapticSelection();
                    setThemeMode(mode);
                  }}
                  style={[styles.segBtn, active && { backgroundColor: colors.card }]}
                >
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GlassCard>

        {/* Units & Rest */}
        <GlassCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Workout Preferences</Text>
          <View style={styles.prefRow}>
            <Text style={[styles.prefLabel, { color: colors.textPrimary }]}>Weight Unit</Text>
            <View style={[styles.miniSeg, { backgroundColor: colors.tertiarySurface }]}>
              {(['kg', 'lbs'] as WeightUnit[]).map((u) => {
                const active = settings.weightUnit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => {
                      hapticSelection();
                      updateSettings({ weightUnit: u });
                    }}
                    style={[styles.miniSegBtn, active && { backgroundColor: colors.accent }]}
                  >
                    <Text style={[styles.miniSegText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                      {u.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.prefRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 12 }]}>
            <Text style={[styles.prefLabel, { color: colors.textPrimary }]}>Default Rest</Text>
            <View style={styles.restRow}>
              {[60, 90, 120, 150].map((sec) => {
                const active = settings.defaultRestSeconds === sec;
                return (
                  <Pressable
                    key={sec}
                    onPress={() => {
                      hapticSelection();
                      updateSettings({ defaultRestSeconds: sec });
                    }}
                    style={[
                      styles.restPill,
                      { backgroundColor: active ? colors.accent : colors.tertiarySurface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.restText,
                        TYPOGRAPHY.tabularNums,
                        { color: active ? '#FFFFFF' : colors.textSecondary },
                      ]}
                    >
                      {sec}s
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </GlassCard>

        {/* Edit Profile */}
        <GlassCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Member Profile</Text>
          <View style={styles.field}>
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Display Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={[styles.input, { backgroundColor: colors.tertiarySurface, color: colors.textPrimary }]}
            />
          </View>
          <View style={styles.field}>
            <Text style={[styles.fieldLbl, { color: colors.textSecondary }]}>Username</Text>
            <TextInput
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              style={[styles.input, { backgroundColor: colors.tertiarySurface, color: colors.textPrimary }]}
            />
          </View>
          <Pressable
            onPress={handleSaveProfile}
            style={[styles.saveBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.saveText}>{savedMsg ? 'Saved!' : 'Save Profile'}</Text>
          </Pressable>
        </GlassCard>

        {/* Data & Account */}
        <GlassCard style={styles.card}>
          <Pressable
            onPress={() => setResetConfirm(true)}
            style={[styles.actionBtn, { backgroundColor: colors.tertiarySurface }]}
          >
            <RotateCcw size={16} color={colors.textPrimary} />
            <Text style={[styles.actionText, { color: colors.textPrimary }]}>
              Reset 6-Week Demo Data
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              logout();
              router.replace('/auth');
            }}
            style={[styles.actionBtn, { backgroundColor: colors.dangerSoft }]}
          >
            <LogOut size={16} color={colors.danger} />
            <Text style={[styles.actionText, { color: colors.danger }]}>
              Log Out (Preview Login UI)
            </Text>
          </Pressable>
        </GlassCard>

        {/* About & Attribution */}
        <View style={styles.aboutFooter}>
          <Text style={[styles.aboutTitle, { color: colors.textSecondary }]}>Nexusgym v1.0</Text>
          <Text style={[styles.aboutNote, { color: colors.textTertiary }]}>
            Exercise animations powered by ExerciseDB (AscendAPI)
          </Text>
        </View>
      </ScrollView>

      <ConfirmModal
        visible={resetConfirm}
        title="Reset Demo Data?"
        message="This restores the original 16 workouts, 4 routines, measurements, and check-ins."
        confirmLabel="Reset"
        destructive
        onCancel={() => setResetConfirm(false)}
        onConfirm={() => {
          resetDemoData();
          hapticSuccess();
          setResetConfirm(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 17, fontWeight: '700' },
  scroll: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  segment: { flexDirection: 'row', padding: 3, borderRadius: RADII.input },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segText: { fontSize: 13, fontWeight: '600' },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  prefLabel: { fontSize: 14, fontWeight: '600' },
  miniSeg: { flexDirection: 'row', padding: 3, borderRadius: 10, gap: 2 },
  miniSegBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  miniSegText: { fontSize: 12, fontWeight: '700' },
  restRow: { flexDirection: 'row', gap: 6 },
  restPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.full },
  restText: { fontSize: 12, fontWeight: '700' },
  field: { gap: 4 },
  fieldLbl: { fontSize: 12, fontWeight: '600' },
  input: { borderRadius: RADII.input, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  saveBtn: { paddingVertical: 12, borderRadius: RADII.input, alignItems: 'center' },
  saveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADII.input,
  },
  actionText: { fontSize: 14, fontWeight: '700' },
  aboutFooter: { alignItems: 'center', gap: 3, paddingTop: 6, paddingBottom: 12 },
  aboutTitle: { fontSize: 12, fontWeight: '600' },
  aboutNote: { fontSize: 11, textAlign: 'center' },
});
