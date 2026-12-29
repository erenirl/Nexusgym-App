import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { ExerciseDefinition } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII } from '@/theme/tokens';
import { ExerciseCatalogList } from '@/components/exercise/ExerciseCatalogList';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticLight, hapticSelection } from '@/utils/haptics';

export default function ExercisePickerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    mode?: 'multi' | 'replace';
    target?: 'active' | 'routine';
    replaceExId?: string;
  }>();
  const { colors } = useTheme();
  const { t, fmt } = useTranslation();

  const addCustomExercise = useAppStore((s) => s.addCustomExercise);
  const addExercisesToActive = useAppStore((s) => s.addExercisesToActive);
  const replaceExerciseInActive = useAppStore((s) => s.replaceExerciseInActive);
  const setPendingRoutineExerciseIds = useAppStore((s) => s.setPendingRoutineExerciseIds);

  const isReplace = params.mode === 'replace' && Boolean(params.replaceExId);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handlePressExercise = (ex: ExerciseDefinition, fromOnline: boolean) => {
    if (fromOnline) addCustomExercise(ex);
    if (isReplace && params.replaceExId) {
      hapticLight();
      replaceExerciseInActive(params.replaceExId, ex.id);
      router.back();
      return;
    }
    hapticSelection();
    setSelectedIds((prev) =>
      prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
    );
  };

  const handleConfirmMulti = () => {
    if (selectedIds.length === 0) return;
    hapticLight();
    if (params.target === 'routine') {
      setPendingRoutineExerciseIds(selectedIds);
    } else {
      addExercisesToActive(selectedIds);
    }
    router.back();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
          {isReplace ? t.picker.replaceTitle : t.picker.addTitle}
        </Text>
        <View style={{ width: 34 }} />
      </View>

      <ExerciseCatalogList
        selectedIds={isReplace ? [] : selectedIds}
        bottomInset={selectedIds.length > 0 ? 96 : 36}
        onPressExercise={handlePressExercise}
      />

      {!isReplace && selectedIds.length > 0 && (
        <View
          style={[
            styles.stickyFooter,
            { backgroundColor: colors.canvas, borderTopColor: colors.border },
          ]}
        >
          <AnimatedPressable
            haptic="light"
            onPress={handleConfirmMulti}
            style={[styles.confirmBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.confirmText}>
              {selectedIds.length === 1
                ? t.picker.addSingle
                : fmt(t.picker.addMultiple, { n: selectedIds.length })}
            </Text>
          </AnimatedPressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 17, fontWeight: '700' },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  confirmBtn: {
    paddingVertical: 14,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    includeFontPadding: false,
  },
});
