import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { formatRestLabel } from '@/utils/formatters';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticSelection } from '@/utils/haptics';

interface RestTimerWheelSheetProps {
  visible: boolean;
  exerciseName: string;
  currentSeconds: number;
  onConfirm: (seconds: number) => void;
  onClose: () => void;
}

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const PAD_HEIGHT = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

const REST_STEPS: number[] = [
  0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 270, 300,
];

export function RestTimerWheelSheet({
  visible,
  exerciseName,
  currentSeconds,
  onConfirm,
  onClose,
}: RestTimerWheelSheetProps) {
  const { colors } = useTheme();
  const { t, language } = useTranslation();
  const scrollRef = useRef<ScrollView>(null);

  const initialIdx = useMemo(() => {
    let best = 0;
    let bestDiff = Infinity;
    REST_STEPS.forEach((s, i) => {
      const d = Math.abs(s - currentSeconds);
      if (d < bestDiff) {
        bestDiff = d;
        best = i;
      }
    });
    return best;
  }, [currentSeconds]);

  const [selectedIdx, setSelectedIdx] = useState(initialIdx);
  const selectedRef = useRef(initialIdx);
  selectedRef.current = selectedIdx;

  useEffect(() => {
    if (visible) {
      setSelectedIdx(initialIdx);
      const timer = setTimeout(() => {
        (scrollRef.current as unknown as {
          scrollTo?: (opts: { y: number; animated: boolean }) => void;
        })?.scrollTo?.({ y: initialIdx * ITEM_HEIGHT, animated: false });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [visible, initialIdx]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.max(
      0,
      Math.min(REST_STEPS.length - 1, Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT))
    );
    if (idx !== selectedRef.current) {
      setSelectedIdx(idx);
      hapticSelection();
    }
  };

  const handleTapItem = (idx: number) => {
    setSelectedIdx(idx);
    hapticSelection();
    (scrollRef.current as unknown as {
      scrollTo?: (opts: { y: number; animated: boolean }) => void;
    })?.scrollTo?.({ y: idx * ITEM_HEIGHT, animated: true });
  };

  return (
    <BottomSheetModal
      visible={visible}
      title={t.restTimer.title}
      subtitle={exerciseName}
      onClose={onClose}
    >
      <View style={styles.wheelContainer}>
        <View
          pointerEvents="none"
          style={[
            styles.highlightBand,
            { backgroundColor: colors.tertiarySurface, borderColor: colors.border },
          ]}
        />

        <ScrollView
          ref={scrollRef as never}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onMomentumScrollEnd={handleScroll}
          contentContainerStyle={{ paddingVertical: PAD_HEIGHT }}
          style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS }}
        >
          {REST_STEPS.map((sec, idx) => {
            const dist = Math.abs(idx - selectedIdx);
            const isActive = dist === 0;
            const opacity = isActive ? 1 : dist === 1 ? 0.55 : 0.25;
            const label = sec === 0 ? t.common.off : formatRestLabel(sec, language);
            return (
              <Pressable key={sec} onPress={() => handleTapItem(idx)} style={styles.item}>
                <Text
                  style={[
                    styles.itemText,
                    TYPOGRAPHY.tabularNums,
                    {
                      color: isActive ? colors.textPrimary : colors.textSecondary,
                      opacity,
                      fontWeight: isActive ? '800' : '600',
                      fontSize: isActive ? 20 : 16,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <AnimatedPressable
        haptic="light"
        onPress={() => {
          onConfirm(REST_STEPS[selectedIdx]);
          onClose();
        }}
        style={[styles.doneBtn, { backgroundColor: colors.accent }]}
      >
        <Text style={styles.doneText}>{t.common.done}</Text>
      </AnimatedPressable>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  wheelContainer: { position: 'relative', marginVertical: 8, justifyContent: 'center' },
  highlightBand: {
    position: 'absolute',
    left: 4,
    right: 4,
    top: PAD_HEIGHT,
    height: ITEM_HEIGHT,
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
  },
  item: { height: ITEM_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  itemText: { letterSpacing: -0.2 },
  doneBtn: { marginTop: 10, paddingVertical: 14, borderRadius: RADII.input, alignItems: 'center' },
  doneText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', includeFontPadding: false },
});
