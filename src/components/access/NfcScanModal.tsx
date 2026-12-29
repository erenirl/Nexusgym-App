import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { CheckCircle2, Smartphone, Wifi } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { RADII } from '@/theme/tokens';
import { accessAdapter } from '@/services/accessAdapter';
import { hapticSuccess } from '@/utils/haptics';

interface NfcScanModalProps {
  visible: boolean;
  memberId: string;
  onGranted: (gateName: string) => void;
  onClose: () => void;
}

export function NfcScanModal({ visible, memberId, onGranted, onClose }: NfcScanModalProps) {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'ready' | 'granted'>('ready');
  const [gateName, setGateName] = useState('Main Turnstile A');
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setStatus('ready');
      pulse.value = withRepeat(
        withTiming(1, { duration: 1500, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = 0;
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    }
    return () => {
      cancelAnimation(pulse);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [visible, pulse]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.9 }],
    opacity: (1 - pulse.value) * 0.45,
  }));

  const ring2Style = useAnimatedStyle(() => {
    const t = (pulse.value + 0.5) % 1;
    return {
      transform: [{ scale: 1 + t * 0.9 }],
      opacity: (1 - t) * 0.35,
    };
  });

  const handleSimulateTap = async () => {
    const res = await accessAdapter.startNfcSession(memberId, 'Main Turnstile A');
    setGateName(res.gateName);
    setStatus('granted');
    hapticSuccess();
    onGranted(res.gateName);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, 1300);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlayBg }]} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: colors.secondarySurface }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {status === 'granted' ? 'Access Granted' : 'Ready to Scan'}
          </Text>

          <View style={styles.orbWrap}>
            {status === 'ready' && (
              <>
                <Animated.View
                  style={[styles.ring, { borderColor: colors.accent }, ring1Style]}
                />
                <Animated.View
                  style={[styles.ring, { borderColor: colors.accent }, ring2Style]}
                />
              </>
            )}
            <View
              style={[
                styles.orb,
                {
                  backgroundColor:
                    status === 'granted' ? colors.success : colors.accent,
                },
              ]}
            >
              {status === 'granted' ? (
                <CheckCircle2 size={46} color="#FFFFFF" />
              ) : (
                <Wifi size={42} color="#FFFFFF" style={{ transform: [{ rotate: '90deg' }] }} />
              )}
            </View>
          </View>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {status === 'granted'
              ? `Turnstile unlocked · ${gateName}`
              : 'Hold your phone near the Nexusgym NFC reader at the turnstile.'}
          </Text>

          {status === 'ready' ? (
            <Pressable
              onPress={handleSimulateTap}
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            >
              <Smartphone size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Simulate Turnstile Tap</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={onClose}
            style={[styles.cancelBtn, { backgroundColor: colors.tertiarySurface }]}
          >
            <Text style={[styles.cancelText, { color: colors.textPrimary }]}>
              {status === 'granted' ? 'Done' : 'Cancel'}
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 34,
    alignItems: 'center',
    gap: 16,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  orbWrap: {
    width: 150,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  ring: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
  },
  orb: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 280,
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADII.input,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
