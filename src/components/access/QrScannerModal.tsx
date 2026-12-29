import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { CheckCircle2, ScanLine, X } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { RADII } from '@/theme/tokens';
import { accessAdapter } from '@/services/accessAdapter';
import { hapticSuccess } from '@/utils/haptics';

interface QrScannerModalProps {
  visible: boolean;
  memberId: string;
  onGranted: (gateName: string) => void;
  onClose: () => void;
}

export function QrScannerModal({ visible, memberId, onGranted, onClose }: QrScannerModalProps) {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [handled, setHandled] = useState(false);
  const [gateName, setGateName] = useState('Main Turnstile');
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      setHandled(false);
    } else if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [visible]);

  const handleCode = async (data: string) => {
    if (handled) return;
    setHandled(true);
    const res = await accessAdapter.validateTurnstileQr(data, memberId);
    setGateName(res.gateName);
    hapticSuccess();
    onGranted(res.gateName);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, 1200);
  };

  const canRenderNativeCamera = Platform.OS !== 'web' && permission?.granted;

  return (
    <Modal visible={visible} transparent={false} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: '#0A0D14' }]}>
        <View style={styles.topBar}>
          <Text style={styles.topTitle}>Scan Turnstile QR</Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.viewfinderWrap}>
          {canRenderNativeCamera ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => handleCode(data)}
            />
          ) : (
            <View style={styles.fallbackCam}>
              <ScanLine size={54} color="rgba(255,255,255,0.45)" />
              <Text style={styles.fallbackText}>
                {Platform.OS === 'web'
                  ? 'Web Preview Camera Simulator'
                  : 'Camera permission needed for live QR scanning'}
              </Text>
              {Platform.OS !== 'web' && !permission?.granted && (
                <Pressable
                  onPress={requestPermission}
                  style={[styles.permBtn, { backgroundColor: colors.accent }]}
                >
                  <Text style={styles.permBtnText}>Enable Camera</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Crisp corner frame overlay */}
          <View style={styles.reticle} pointerEvents="none">
            <View style={[styles.corner, styles.tl, { borderColor: handled ? colors.success : colors.accent }]} />
            <View style={[styles.corner, styles.tr, { borderColor: handled ? colors.success : colors.accent }]} />
            <View style={[styles.corner, styles.bl, { borderColor: handled ? colors.success : colors.accent }]} />
            <View style={[styles.corner, styles.br, { borderColor: handled ? colors.success : colors.accent }]} />
            {handled && (
              <View style={styles.grantedOverlay}>
                <CheckCircle2 size={56} color={colors.success} />
                <Text style={styles.grantedText}>Unlocked · {gateName}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerHint}>
            Align the QR code displayed on the Nexusgym turnstile screen inside the frame.
          </Text>
          <Pressable
            onPress={() => handleCode('NEXUS_TURNSTILE_EXPRESS_02')}
            style={[styles.simBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.simBtnText}>Simulate Turnstile Scan</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewfinderWrap: {
    flex: 1,
    marginVertical: 28,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#131926',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCam: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  fallbackText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    textAlign: 'center',
  },
  permBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.full,
    marginTop: 4,
  },
  permBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  reticle: {
    position: 'absolute',
    width: 230,
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderWidth: 4,
  },
  tl: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 12 },
  tr: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 12 },
  bl: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 12 },
  br: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 12 },
  grantedOverlay: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(10,13,20,0.82)',
    padding: 20,
    borderRadius: 18,
  },
  grantedText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    gap: 14,
  },
  footerHint: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  simBtn: {
    paddingVertical: 15,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  simBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
