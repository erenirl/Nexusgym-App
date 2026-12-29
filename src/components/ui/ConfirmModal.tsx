import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { RADII } from '@/theme/tokens';
import { BottomSheetModal } from './BottomSheetModal';
import { AnimatedPressable } from './AnimatedPressable';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { colors } = useTheme();

  return (
    <BottomSheetModal visible={visible} title={title} onClose={onCancel}>
      <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      <View style={styles.actions}>
        <AnimatedPressable
          haptic="selection"
          onPress={onCancel}
          style={[styles.btn, { backgroundColor: colors.tertiarySurface }]}
        >
          <Text style={[styles.btnText, { color: colors.textPrimary }]}>
            {cancelLabel}
          </Text>
        </AnimatedPressable>
        <AnimatedPressable
          haptic="light"
          onPress={onConfirm}
          style={[
            styles.btn,
            { backgroundColor: destructive ? colors.danger : colors.accent },
          ]}
        >
          <Text style={[styles.btnText, { color: '#FFFFFF' }]}>{confirmLabel}</Text>
        </AnimatedPressable>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
