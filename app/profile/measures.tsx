import React, { useMemo, useState } from 'react';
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
import { ArrowLeft, Plus, Trash2 } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { displayWeightNum, formatShortDate, formatWeight, toKg } from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { ProgressLineChart } from '@/components/charts/ProgressLineChart';
import { hapticSuccess } from '@/utils/haptics';

export default function MeasuresScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const measurements = useAppStore((s) => s.measurements);
  const unit = useAppStore((s) => s.settings.weightUnit);
  const addMeasurement = useAppStore((s) => s.addMeasurement);
  const deleteMeasurement = useAppStore((s) => s.deleteMeasurement);

  const [weightInput, setWeightInput] = useState('');
  const [bfInput, setBfInput] = useState('');

  const latest = measurements[measurements.length - 1];

  const weightSeries = useMemo(
    () =>
      measurements.map((m) => ({
        xLabel: formatShortDate(m.dateIso),
        value: displayWeightNum(m.bodyWeightKg, unit),
        dateIso: m.dateIso,
        detailLabel: formatWeight(m.bodyWeightKg, unit),
      })),
    [measurements, unit]
  );

  const handleLog = () => {
    const val = parseFloat(weightInput);
    if (!Number.isFinite(val) || val <= 0) return;
    const bf = parseFloat(bfInput);
    addMeasurement({
      dateIso: new Date().toISOString(),
      bodyWeightKg: toKg(val, unit),
      bodyFatPct: Number.isFinite(bf) && bf > 0 ? bf : undefined,
    });
    hapticSuccess();
    setWeightInput('');
    setBfInput('');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Measures</Text>
        <View style={{ width: 34 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <GlassCard style={styles.card}>
          <Text style={[styles.lbl, { color: colors.textSecondary }]}>Current Body Weight</Text>
          <Text style={[styles.bigVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
            {latest ? formatWeight(latest.bodyWeightKg, unit) : '—'}
          </Text>
          <ProgressLineChart points={weightSeries} height={180} unitSuffix={` ${unit}`} showArea />
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Log Measurement</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={weightInput}
              onChangeText={setWeightInput}
              keyboardType="decimal-pad"
              placeholder={`Weight (${unit})`}
              placeholderTextColor={colors.textTertiary}
              style={[styles.input, TYPOGRAPHY.tabularNums, { backgroundColor: colors.tertiarySurface, color: colors.textPrimary }]}
            />
            <TextInput
              value={bfInput}
              onChangeText={setBfInput}
              keyboardType="decimal-pad"
              placeholder="Body Fat %"
              placeholderTextColor={colors.textTertiary}
              style={[styles.input, TYPOGRAPHY.tabularNums, { backgroundColor: colors.tertiarySurface, color: colors.textPrimary }]}
            />
          </View>
          <Pressable
            onPress={handleLog}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
          >
            <Plus size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add Entry</Text>
          </Pressable>
        </GlassCard>

        <GlassCard style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>History</Text>
          {[...measurements].reverse().map((m, i) => (
            <View
              key={m.id}
              style={[
                styles.histRow,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
              ]}
            >
              <View>
                <Text style={[styles.histVal, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                  {formatWeight(m.bodyWeightKg, unit)}
                  {m.bodyFatPct ? ` · ${m.bodyFatPct.toFixed(1)}% BF` : ''}
                </Text>
                <Text style={[styles.histDate, { color: colors.textSecondary }]}>
                  {formatShortDate(m.dateIso)}
                </Text>
              </View>
              <Pressable onPress={() => deleteMeasurement(m.id)} style={{ padding: 6 }}>
                <Trash2 size={16} color={colors.textTertiary} />
              </Pressable>
            </View>
          ))}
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
  card: { gap: 10 },
  lbl: { fontSize: 12, fontWeight: '600' },
  bigVal: { fontSize: 28, fontWeight: '800' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  inputRow: { flexDirection: 'row', gap: 10 },
  input: { flex: 1, borderRadius: RADII.input, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: RADII.input },
  addBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  histVal: { fontSize: 15, fontWeight: '600' },
  histDate: { fontSize: 12, marginTop: 1 },
});
