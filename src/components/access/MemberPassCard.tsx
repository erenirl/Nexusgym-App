import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { ShieldCheck } from 'lucide-react-native';
import { UserProfile } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { accessAdapter, PASS_ROTATION_SECONDS } from '@/services/accessAdapter';
import { buildQrMatrix } from '@/utils/qrMatrix';

interface MemberPassCardProps {
  user: UserProfile;
}

const QrCountdownFooter = React.memo(function QrCountdownFooter({
  memberId,
  onWindowChange,
}: {
  memberId: string;
  onWindowChange: (windowIdx: number, token: string) => void;
}) {
  const { colors } = useTheme();
  const { t, fmt } = useTranslation();
  const [secondsRemaining, setSecondsRemaining] = useState(
    () => accessAdapter.generateRotatingPassToken(memberId).secondsRemaining
  );

  useEffect(() => {
    let lastWin = accessAdapter.generateRotatingPassToken(memberId).windowIndex;
    const tick = () => {
      const next = accessAdapter.generateRotatingPassToken(memberId);
      setSecondsRemaining(next.secondsRemaining);
      if (next.windowIndex !== lastWin) {
        lastWin = next.windowIndex;
        onWindowChange(next.windowIndex, next.token);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [memberId, onWindowChange]);

  const pct = (secondsRemaining / PASS_ROTATION_SECONDS) * 100;

  return (
    <View style={styles.countdownWrap}>
      <View style={styles.timerRow}>
        <ShieldCheck size={13} color={colors.success} />
        <Text style={[styles.timerLabel, TYPOGRAPHY.tabularNums, { color: colors.passSubtext }]}>
          {fmt(t.access.rotatesIn, { s: secondsRemaining })}
        </Text>
      </View>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${pct}%`, backgroundColor: colors.accent },
          ]}
        />
      </View>
    </View>
  );
});

export function MemberPassCard({ user }: MemberPassCardProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [passToken, setPassToken] = useState(
    () => accessAdapter.generateRotatingPassToken(user.memberId).token
  );

  const handleWindowChange = React.useCallback((_win: number, token: string) => {
    setPassToken(token);
  }, []);

  const qrMatrix = useMemo(() => buildQrMatrix(passToken), [passToken]);
  const qrSize = 164;
  const cell = qrSize / qrMatrix.length;

  return (
    <LinearGradient
      colors={[colors.passGradientStart, colors.passGradientMid, colors.passGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, { borderColor: 'rgba(255,255,255,0.14)' }]}
    >
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Svg width={22} height={22} viewBox="0 0 24 24" pointerEvents="none">
            <Path
              d="M4 18V6L12 14L20 6V18"
              fill="none"
              stroke={colors.accent}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <View>
            <Text style={[styles.brandName, { color: colors.passText }]}>NEXUSGYM</Text>
            <Text style={[styles.tierText, { color: colors.passSubtext }]}>
              {user.membershipTier}
            </Text>
          </View>
        </View>
        <View style={[styles.statusPill, { backgroundColor: 'rgba(48,209,88,0.22)' }]}>
          <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.statusText, { color: colors.success }]}>{t.access.active}</Text>
        </View>
      </View>

      <View style={styles.qrFrameWrap}>
        <View style={styles.qrBox}>
          <Svg width={qrSize} height={qrSize} viewBox={`0 0 ${qrSize} ${qrSize}`} pointerEvents="none">
            <Rect x={0} y={0} width={qrSize} height={qrSize} fill="#FFFFFF" rx={4} />
            {qrMatrix.map((row, r) =>
              row.map((dark, c) =>
                dark ? (
                  <Rect
                    key={`${r}_${c}`}
                    x={c * cell}
                    y={r * cell}
                    width={cell + 0.25}
                    height={cell + 0.25}
                    fill="#111827"
                  />
                ) : null
              )
            )}
          </Svg>
        </View>
        <QrCountdownFooter memberId={user.memberId} onWindowChange={handleWindowChange} />
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={[styles.metaLabel, { color: colors.passSubtext }]}>{t.access.member}</Text>
          <Text style={[styles.memberName, { color: colors.passText }]}>{user.name}</Text>
        </View>
        <View style={styles.rightMeta}>
          <Text style={[styles.metaLabel, { color: colors.passSubtext }]}>{t.access.id}</Text>
          <Text style={[styles.memberId, TYPOGRAPHY.tabularNums, { color: colors.passText }]}>
            {user.memberId}
          </Text>
        </View>
        <View style={styles.rightMeta}>
          <Text style={[styles.metaLabel, { color: colors.passSubtext }]}>{t.access.validThru}</Text>
          <Text style={[styles.memberId, TYPOGRAPHY.tabularNums, { color: colors.passText }]}>
            {user.membershipExpiry}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 18,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { fontSize: 15, fontWeight: '800', letterSpacing: 1.4 },
  tierText: { fontSize: 11, fontWeight: '500' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  qrFrameWrap: { alignItems: 'center', gap: 10 },
  qrBox: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 18 },
  countdownWrap: { width: '100%', alignItems: 'center', gap: 8 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timerLabel: { fontSize: 12, fontWeight: '500' },
  progressTrack: {
    width: '72%',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 2 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  rightMeta: { alignItems: 'flex-end' },
  metaLabel: { fontSize: 9, fontWeight: '600', letterSpacing: 1, marginBottom: 2 },
  memberName: { fontSize: 15, fontWeight: '700' },
  memberId: { fontSize: 13, fontWeight: '600' },
});
