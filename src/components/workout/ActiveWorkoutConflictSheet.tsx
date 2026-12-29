import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII } from '@/theme/tokens';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';

interface ActiveWorkoutConflictSheetProps {
  visible: boolean;
  onResume: () => void;
  onStartNew: () => void;
  onCancel: () => void;
}

/**
 * Exact 3-button conflict guard when an active workout is already in progress.
 */
export function ActiveWorkoutConflictSheet({
  visible,
  onResume,
  onStartNew,
  onCancel,
}: ActiveWorkoutConflictSheetProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <BottomSheetModal
      visible={visible}
      title={t.conflict.title}
      subtitle={t.conflict.message}
      onClose={onCancel}
    >
      <View style={styles.stack}>
        <AnimatedPressable
          haptic="light"
          onPress={() => {
            onCancel();
            onResume();
          }}
          style={[styles.btn, { backgroundColor: colors.accent }]}
        >
          <Text style={[styles.btnText, { color: '#FFFFFF' }]}>{t.conflict.resume}</Text>
        </AnimatedPressable>

        <AnimatedPressable
          haptic="selection"
          onPress={() => {
            onCancel();
            onStartNew();
          }}
          style={[styles.btn, { backgroundColor: colors.tertiarySurface }]}
        >
          <Text style={[styles.btnText, { color: colors.danger }]}>{t.conflict.startNew}</Text>
        </AnimatedPressable>

        <AnimatedPressable
          haptic="selection"
          onPress={onCancel}
          style={[styles.btn, { backgroundColor: colors.secondarySurface }]}
        >
          <Text style={[styles.btnText, { color: colors.textPrimary }]}>{t.conflict.cancel}</Text>
        </AnimatedPressable>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10, paddingTop: 4 },
  btn: {
    width: '100%',
    minHeight: 50,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
