import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';
import { RADII } from '@/theme/tokens';
import { BottomSheetModal } from './BottomSheetModal';
import { AnimatedPressable } from './AnimatedPressable';

export interface SheetAction {
  label: string;
  subtitle?: string;
  destructive?: boolean;
  onPress: () => void;
}

interface ActionSheetModalProps {
  visible: boolean;
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
}

export function ActionSheetModal({
  visible,
  title,
  actions,
  onClose,
}: ActionSheetModalProps) {
  const { colors } = useTheme();

  return (
    <BottomSheetModal visible={visible} title={title} onClose={onClose}>
      <View
        style={[
          styles.group,
          { backgroundColor: colors.tertiarySurface, borderColor: colors.border },
        ]}
      >
        {actions.map((action, i) => (
          <AnimatedPressable
            key={action.label + i}
            haptic="selection"
            pressScale={0.985}
            onPress={() => {
              onClose();
              action.onPress();
            }}
            style={[
              styles.row,
              i < actions.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: action.destructive ? colors.danger : colors.textPrimary },
              ]}
            >
              {action.label}
            </Text>
            {action.subtitle ? (
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {action.subtitle}
              </Text>
            ) : null}
          </AnimatedPressable>
        ))}
      </View>

      <AnimatedPressable
        haptic="selection"
        onPress={onClose}
        style={[styles.cancelBtn, { backgroundColor: colors.secondarySurface }]}
      >
        <Text style={[styles.cancelText, { color: colors.accent }]}>Cancel</Text>
      </AnimatedPressable>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 10,
  },
  row: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 2,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12,
  },
  cancelBtn: {
    borderRadius: RADII.input,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
