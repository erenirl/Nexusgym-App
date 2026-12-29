import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { ShieldCheck } from 'lucide-react-native';
import { UserProfile } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { accessAdapter, PASS_ROTATION_SECONDS } from '@/services/accessAdapter';
import { buildQrMatrix } from '@/utils/qrMatrix';

interface MemberPassCardProps {
  user: UserProfile;
}

export function MemberPassCard({ user }: MemberPassCardProps) {
  const { colors } = useTheme();
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const pass = useMemo(
    () => accessAdapter.generateRotatingPassToken(user.memberId, nowMs),
    [user.memberId, nowMs]
  );

  const qrMatrix = useMemo(() => buildQrMatrix(pass.token, 25), [pass.token]);
  const pct = (pass.secondsRemaining / PASS_ROTATION_SECONDS) * 100;
  const qrSize = 164;
  const cell = qrSize / qrMatrix.length;

  return (
    <LinearGradient
      colors={[colors.passGradientStart, colors.passGradientMid, colors.passGradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, { borderColor: 'rgba(255,255,255,0.14)' }]}
    >
      {/* Header row */}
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
          <Text style={[styles.statusText, { color: colors.success }]}>ACTIVE</Text>
        </View>
      </View>

      {/* Live Rotating QR Code */}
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
                    width={cell + 0.3}
                    height={cell + 0.3}
                    fill="#111827"
                  />
                ) : null
              )
            )}
          </Svg>
        </View>
        <View style={styles.timerRow}>
          <ShieldCheck size={13} color={colors.success} />
          <Text style={[styles.timerLabel, TYPOGRAPHY.tabularNums, { color: colors.passSubtext }]}>
            Rotating QR refreshes in {pass.secondsRemaining}s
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

      {/* Member Info Footer */}
      <View style={styles.footer}>
        <View>
          <Text style={[styles.metaLabel, { color: colors.passSubtext }]}>MEMBER</Text>
          <Text style={[styles.memberName, { color: colors.passText }]}>{user.name}</Text>
        </View>
        <View style={styles.rightMeta}>
          <Text style={[styles.metaLabel, { color: colors.passSubtext }]}>ID</Text>
          <Text style={[styles.memberId, TYPOGRAPHY.tabularNums, { color: colors.passText }]}>
            {user.memberId}
          </Text>
        </View>
        <View style={styles.rightMeta}>
          <Text style={[styles.metaLabel, { color: colors.passSubtext }]}>VALID THRU</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  tierText: {
    fontSize: 11,
    fontWeight: '500',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  qrFrameWrap: {
    alignItems: 'center',
    gap: 10,
  },
  qrBox: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 18,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  progressTrack: {
    width: '72%',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  rightMeta: {
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 2,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
  },
  memberId: {
    fontSize: 13,
    fontWeight: '600',
  },
});
