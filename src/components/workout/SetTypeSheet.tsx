import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HelpCircle, X } from 'lucide-react-native';
import { SetType } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { BottomSheetModal } from '@/components/ui/BottomSheetModal';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { InfoDialogModal } from '@/components/ui/InfoDialogModal';

interface SetTypeSheetProps {
  visible: boolean;
  currentType: SetType;
  onSelectType: (type: SetType) => void;
  onRemoveSet: () => void;
  onClose: () => void;
}

const SET_HELP: Record<SetType, { title: string; body: string }> = {
  W: {
    title: 'Warm Up Set',
    body: 'A lighter preparation set performed before heavy working sets to warm joints, dial in form, and ramp up nervous system readiness. Excluded from PR calculations.',
  },
  N: {
    title: 'Normal Set',
    body: 'A standard working set logged toward your total volume, muscle recovery load, and Personal Records.',
  },
  F: {
    title: 'Failure Set',
    body: 'A set performed until momentary muscular failure where another clean repetition is not possible with strict technique.',
  },
  D: {
    title: 'Drop Set',
    body: 'Performed immediately after a working or failure set by dropping the load and continuing reps with minimal rest to extend time under tension.',
  },
};

export function SetTypeSheet({
  visible,
  currentType,
  onSelectType,
  onRemoveSet,
  onClose,
}: SetTypeSheetProps) {
  const { colors } = useTheme();
  const [helpType, setHelpType] = useState<SetType | null>(null);

  const rows: {
    type: SetType;
    badge: string;
    label: string;
    badgeBg: string;
    badgeColor: string;
  }[] = [
    { type: 'W', badge: 'W', label: 'Warm Up Set', badgeBg: colors.warmupBg, badgeColor: colors.warmupText },
    { type: 'N', badge: '1', label: 'Normal Set', badgeBg: colors.secondarySurface, badgeColor: colors.textPrimary },
    { type: 'F', badge: 'F', label: 'Failure Set', badgeBg: colors.failureBg, badgeColor: colors.failureText },
    { type: 'D', badge: 'D', label: 'Drop Set', badgeBg: colors.dropBg, badgeColor: colors.dropText },
  ];

  return (
    <>
      <BottomSheetModal visible={visible} title="Select Set Type" onClose={onClose}>
        <View
          style={[
            styles.group,
            { backgroundColor: colors.tertiarySurface, borderColor: colors.border },
          ]}
        >
          {rows.map((r) => {
            const active = currentType === r.type;
            return (
              <View
                key={r.type}
                style={[
                  styles.rowWrap,
                  { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
                  active && { backgroundColor: colors.accentSoft },
                ]}
              >
                <AnimatedPressable
                  haptic="light"
                  pressScale={0.985}
                  onPress={() => {
                    onSelectType(r.type);
                    onClose();
                  }}
                  style={styles.rowMain}
                >
                  <View style={[styles.badge, { backgroundColor: r.badgeBg }]}>
                    <Text style={[styles.badgeText, { color: r.badgeColor }]}>{r.badge}</Text>
                  </View>
                  <Text
                    style={[
                      styles.rowLabel,
                      { color: active ? colors.accent : colors.textPrimary },
                    ]}
                  >
                    {r.label}
                  </Text>
                </AnimatedPressable>
                <AnimatedPressable
                  haptic="selection"
                  pressScale={0.9}
                  onPress={() => setHelpType(r.type)}
                  style={styles.helpBtn}
                  accessibilityLabel={`About ${r.label}`}
                >
                  <HelpCircle size={18} color={colors.textTertiary} />
                </AnimatedPressable>
              </View>
            );
          })}

          <AnimatedPressable
            haptic="light"
            pressScale={0.985}
            onPress={() => {
              onRemoveSet();
              onClose();
            }}
            style={styles.removeRow}
          >
            <View style={[styles.badge, { backgroundColor: colors.dangerSoft }]}>
              <X size={15} color={colors.danger} strokeWidth={2.8} />
            </View>
            <Text style={[styles.rowLabel, { color: colors.danger }]}>Remove Set</Text>
          </AnimatedPressable>
        </View>
      </BottomSheetModal>

      <InfoDialogModal
        visible={Boolean(helpType)}
        title={helpType ? SET_HELP[helpType].title : ''}
        message={helpType ? SET_HELP[helpType].body : ''}
        onClose={() => setHelpType(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowWrap: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  removeRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
  },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '800',
    includeFontPadding: false,
  },
  rowLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    includeFontPadding: false,
  },
  helpBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
