import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2, QrCode, Smartphone, Wifi } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { MemberPassCard } from '@/components/access/MemberPassCard';
import { NfcScanModal } from '@/components/access/NfcScanModal';
import { QrScannerModal } from '@/components/access/QrScannerModal';
import { GlassCard } from '@/components/ui/GlassCard';
import { formatRelativeDay, formatTime } from '@/utils/formatters';

export default function AccessPassScreen() {
  const { colors } = useTheme();
  const { t, language, fmt } = useTranslation();
  const user = useAppStore((s) => s.user);
  const checkIns = useAppStore((s) => s.checkIns);
  const hasActiveWorkout = useAppStore((s) => Boolean(s.activeWorkout));
  const logCheckIn = useAppStore((s) => s.logCheckIn);

  const [nfcOpen, setNfcOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const handleGranted = (method: 'NFC' | 'QR', gateName: string) => {
    logCheckIn(method, gateName);
    setBanner(fmt(t.access.unlockedBanner, { gate: gateName, method }));
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setBanner(null), 3500);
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
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t.access.title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t.access.subtitle}
          </Text>
        </View>

        {banner && (
          <View
            style={[
              styles.banner,
              { backgroundColor: colors.rowCompleteTint, borderColor: colors.success },
            ]}
          >
            <CheckCircle2 size={18} color={colors.success} />
            <Text style={[styles.bannerText, { color: colors.textPrimary }]}>{banner}</Text>
          </View>
        )}

        <MemberPassCard user={user} />

        {/* Two Primary Entry Controls */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => setNfcOpen(true)}
            style={[styles.entryBtn, { backgroundColor: colors.accent }]}
          >
            <Wifi size={20} color="#FFFFFF" style={{ transform: [{ rotate: '90deg' }] }} />
            <Text style={styles.entryBtnPrimaryText}>{t.access.tapNfc}</Text>
          </Pressable>

          <Pressable
            onPress={() => setQrOpen(true)}
            style={[
              styles.entryBtn,
              { backgroundColor: colors.card, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
            ]}
          >
            <QrCode size={20} color={colors.textPrimary} />
            <Text style={[styles.entryBtnSecText, { color: colors.textPrimary }]}>
              {t.access.scanQr}
            </Text>
          </Pressable>
        </View>

        {/* Check-In History */}
        <GlassCard style={styles.historyCard}>
          <View style={styles.histHeader}>
            <Text style={[styles.histTitle, { color: colors.textPrimary }]}>{t.access.history}</Text>
            <Text style={[styles.histCount, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
              {fmt(t.access.entries, { n: checkIns.length })}
            </Text>
          </View>

          {checkIns.slice(0, 10).map((ci, i) => (
            <View
              key={ci.id}
              style={[
                styles.ciRow,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.ciIcon,
                  { backgroundColor: ci.method === 'NFC' ? colors.accentSoft : colors.tertiarySurface },
                ]}
              >
                {ci.method === 'NFC' ? (
                  <Smartphone size={16} color={colors.accent} />
                ) : (
                  <QrCode size={16} color={colors.textPrimary} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.ciGate, { color: colors.textPrimary }]}>{ci.gateName}</Text>
                <Text style={[styles.ciTime, TYPOGRAPHY.tabularNums, { color: colors.textSecondary }]}>
                  {formatRelativeDay(ci.timestamp, language)} · {formatTime(ci.timestamp)}
                </Text>
              </View>
              <View style={[styles.methodBadge, { backgroundColor: colors.tertiarySurface }]}>
                <Text style={[styles.methodText, { color: colors.textSecondary }]}>{ci.method}</Text>
              </View>
            </View>
          ))}
        </GlassCard>
      </ScrollView>

      <NfcScanModal
        visible={nfcOpen}
        memberId={user.memberId}
        onGranted={(gate) => handleGranted('NFC', gate)}
        onClose={() => setNfcOpen(false)}
      />

      <QrScannerModal
        visible={qrOpen}
        memberId={user.memberId}
        onGranted={(gate) => handleGranted('QR', gate)}
        onClose={() => setQrOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 16, paddingBottom: 32 },
  header: { gap: 2 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 13 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADII.input,
    borderWidth: 1,
  },
  bannerText: { fontSize: 14, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10 },
  entryBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: RADII.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  entryBtnPrimaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  entryBtnSecText: { fontSize: 13, fontWeight: '700' },
  historyCard: { gap: 2 },
  histHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  histTitle: { fontSize: 17, fontWeight: '700' },
  histCount: { fontSize: 12, fontWeight: '600' },
  ciRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  ciIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  ciGate: { fontSize: 14, fontWeight: '600' },
  ciTime: { fontSize: 12, marginTop: 1 },
  methodBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  methodText: { fontSize: 11, fontWeight: '700' },
});
