import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeContext';
import { RADII } from '@/theme/tokens';
import { TIMING_FAST } from '@/theme/motion';
import { AnimatedPressable } from './AnimatedPressable';
import { OverlayHost } from './OverlayPortal';

interface InfoDialogModalProps {
  visible: boolean;
  title: string;
  message: string;
  icon?: React.ReactNode;
  buttonLabel?: string;
  onClose: () => void;
}

export function InfoDialogModal({
  visible,
  title,
  message,
  icon,
  buttonLabel = 'Ok',
  onClose,
}: InfoDialogModalProps) {
  const { colors, isDark } = useTheme();
  const [mounted, setMounted] = useState(visible);

  const progress = useSharedValue(0);

  const finishClose = useCallback(() => {
    setMounted(false);
  }, []);

  const dismiss = useCallback(
    (notify: boolean) => {
      progress.value = withTiming(
        0,
        { duration: 135, easing: Easing.in(Easing.quad) },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)();
            if (notify) runOnJS(onClose)();
          }
        }
      );
    },
    [progress, finishClose, onClose]
  );

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withTiming(1, TIMING_FAST);
    } else if (mounted) {
      dismiss(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.94 + progress.value * 0.06 }],
  }));

  const overlayContent = mounted ? (
    <View style={styles.root}>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable style={{ flex: 1 }} onPress={() => dismiss(true)} />
      </Animated.View>

      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isDark ? 'rgba(255,255,255,0.14)' : colors.border,
          },
          cardStyle,
        ]}
      >
        {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          {message}
        </Text>
        <AnimatedPressable
          haptic="selection"
          onPress={() => dismiss(true)}
          style={[styles.btn, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.btnText}>{buttonLabel}</Text>
        </AnimatedPressable>
      </Animated.View>
    </View>
  ) : null;

  return (
    <OverlayHost
      active={mounted}
      onBackPress={() => {
        dismiss(true);
        return true;
      }}
    >
      {overlayContent}
    </OverlayHost>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    gap: 10,
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 6,
  },
  btn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
