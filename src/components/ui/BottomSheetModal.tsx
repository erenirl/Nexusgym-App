import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeContext';
import { SPRING_SHEET } from '@/theme/motion';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function BottomSheetModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
}: BottomSheetModalProps) {
  const { colors, isDark } = useTheme();
  const { height: screenHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);

  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(screenHeight);

  const finishClose = useCallback(() => {
    setMounted(false);
  }, []);

  const animateClose = useCallback(
    (notifyParent: boolean) => {
      backdropOpacity.value = withTiming(0, { duration: 180 });
      translateY.value = withTiming(
        Math.max(480, screenHeight * 0.75),
        { duration: 210, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)();
            if (notifyParent) runOnJS(onClose)();
          }
        }
      );
    },
    [backdropOpacity, translateY, screenHeight, finishClose, onClose]
  );

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = Math.max(480, screenHeight * 0.65);
      backdropOpacity.value = withTiming(1, { duration: 180 });
      translateY.value = withSpring(0, SPRING_SHEET);
    } else if (mounted) {
      animateClose(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (e.translationY < 0) {
        translateY.value = e.translationY * 0.12;
      } else {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY > 90 || e.velocityY > 600) {
        backdropOpacity.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(
          Math.max(480, screenHeight * 0.75),
          { duration: 200, easing: Easing.in(Easing.cubic) },
          (finished) => {
            if (finished) {
              runOnJS(finishClose)();
              runOnJS(onClose)();
            }
          }
        );
      } else {
        translateY.value = withSpring(0, SPRING_SHEET);
      }
    });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => animateClose(true)}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={styles.backdropPress}
            onPress={() => animateClose(true)}
          />
        </Animated.View>

        <View style={styles.anchor} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: isDark ? 'rgba(255,255,255,0.14)' : colors.border,
              },
              sheetStyle,
            ]}
          >
            <GestureDetector gesture={pan}>
              <View style={styles.dragArea}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: isDark ? '#48484A' : '#D1D1D6' },
                  ]}
                />
                {title ? (
                  <Text style={[styles.title, { color: colors.textPrimary }]}>
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </GestureDetector>

            <View style={styles.body}>{children}</View>
          </Animated.View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  backdropPress: {
    flex: 1,
  },
  anchor: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 430,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingBottom: 28,
    overflow: 'hidden',
  },
  dragArea: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 20,
    gap: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  body: {
    paddingHorizontal: 16,
  },
});
