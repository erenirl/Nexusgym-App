import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2, X } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { getExerciseById } from '@/data/exercises';
import { RoutineExercise, SetType } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import {
  createId,
  displayWeightNum,
  formatDurationInput,
  parseDurationInput,
  parseMinRepRange,
  toKg,
} from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

export default function RoutineEditorScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const routines = useAppStore((s) => s.routines);
  const customExercises = useAppStore((s) => s.customExercises);
  const unit = useAppStore((s) => s.settings.weightUnit);
  const saveRoutine = useAppStore((s) => s.saveRoutine);
  const pendingIds = useAppStore((s) => s.pendingRoutineExerciseIds);
  const consumePendingRoutineExerciseIds = useAppStore(
    (s) => s.consumePendingRoutineExerciseIds
  );

  const existing = id ? routines.find((r) => r.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [splitTag, setSplitTag] = useState(existing?.splitTag ?? 'Push');
  const [exercises, setExercises] = useState<RoutineExercise[]>(existing?.exercises ?? []);
  const [draftWeights, setDraftWeights] = useState<Record<string, string>>({});
  const [draftDurs, setDraftDurs] = useState<Record<string, string>>({});

  // Consume multi-selected exercises returned from /exercise-picker
  useEffect(() => {
    if (pendingIds.length === 0) return;
    const picked = consumePendingRoutineExerciseIds();
    if (picked.length === 0) return;
    setExercises((prev) => [
      ...prev,
      ...picked
        .map((exerciseId) => {
          const def = getExerciseById(exerciseId, customExercises);
          if (!def) return null;
          const isDur = def.trackingType === 'duration';
          const re: RoutineExercise = {
            id: createId('re'),
            exerciseId,
            restSeconds: isDur ? 0 : def.defaultRestSeconds,
            notes: '',
            sets: isDur
              ? [
                  {
                    id: createId('rs'),
                    setType: 'N',
                    targetWeight: 0,
                    targetReps: 0,
                    targetRepRange: '',
                    targetDurationSeconds: 60,
                  },
                ]
              : [0, 1, 2].map(() => ({
                  id: createId('rs'),
                  setType: 'N' as SetType,
                  targetWeight: def.trackingType === 'bodyweight_reps' ? 0 : 20,
                  targetReps: 8,
                  targetRepRange: '8-10',
                })),
          };
          return re;
        })
        .filter((x): x is RoutineExercise => Boolean(x)),
    ]);
  }, [pendingIds, consumePendingRoutineExerciseIds, customExercises]);

  const handleAddSet = (reId: string) => {
    hapticLight();
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== reId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: createId('rs'),
              setType: 'N',
              targetWeight: last?.targetWeight ?? 20,
              targetReps: last?.targetReps ?? 8,
              targetRepRange: last?.targetRepRange ?? '8-10',
              targetDurationSeconds: last?.targetDurationSeconds,
            },
          ],
        };
      })
    );
  };

  const handleDeleteSet = (reId: string, setId: string) => {
    hapticLight();
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== reId ? ex : { ...ex, sets: ex.sets.filter((st) => st.id !== setId) }
      )
    );
  };

  const cycleSetType = (reId: string, setId: string) => {
    const order: SetType[] = ['N', 'W', 'D', 'F'];
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== reId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st) => {
                if (st.id !== setId) return st;
                return { ...st, setType: order[(order.indexOf(st.setType) + 1) % order.length] };
              }),
            }
      )
    );
  };

  const handleWeightChange = (reId: string, setId: string, txt: string) => {
    setDraftWeights((prev) => ({ ...prev, [setId]: txt }));
    const parsed = parseFloat(txt);
    const kg = Number.isFinite(parsed) && parsed >= 0 ? toKg(parsed, unit) : 0;
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== reId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st) =>
                st.id === setId ? { ...st, targetWeight: kg } : st
              ),
            }
      )
    );
  };

  const handleRepRangeChange = (reId: string, setId: string, txt: string) => {
    const minRep = parseMinRepRange(txt);
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== reId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st) =>
                st.id === setId
                  ? { ...st, targetRepRange: txt, targetReps: minRep ?? st.targetReps }
                  : st
              ),
            }
      )
    );
  };

  const handleDurChange = (reId: string, setId: string, txt: string) => {
    setDraftDurs((prev) => ({ ...prev, [setId]: txt }));
    const sec = parseDurationInput(txt);
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== reId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st) =>
                st.id === setId ? { ...st, targetDurationSeconds: sec } : st
              ),
            }
      )
    );
  };

  const handleSave = () => {
    hapticSuccess();
    saveRoutine({
      id: existing?.id ?? createId('rt'),
      name: name.trim() || 'Custom Routine',
      subtitle: `${exercises.length} exercises`,
      splitTag,
      exercises,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    router.back();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top', 'bottom']}>
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.topBtn}>
          <X size={20} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
          {existing ? t.routine.editTitle : t.routine.newTitle}
        </Text>
        <AnimatedPressable
          haptic="light"
          onPress={handleSave}
          style={[styles.saveBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.saveText}>{t.common.save}</Text>
        </AnimatedPressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t.routine.namePlaceholder}
          placeholderTextColor={colors.placeholderText}
          style={[
            styles.titleInput,
            { backgroundColor: colors.card, color: colors.textPrimary, borderColor: colors.border },
          ]}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsRow}>
          {['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body'].map((tag) => {
            const active = splitTag === tag;
            return (
              <Pressable
                key={tag}
                onPress={() => setSplitTag(tag)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: active ? colors.accent : colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.tagText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {tag}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {exercises.map((ex) => {
          const def = getExerciseById(ex.exerciseId, customExercises);
          if (!def) return null;
          const isDur = def.trackingType === 'duration';
          const showWeight =
            def.trackingType === 'weight_reps' || def.trackingType === 'weighted_bodyweight';

          return (
            <GlassCard key={ex.id} style={styles.exCard}>
              <View style={styles.exHead}>
                <Text style={[styles.exName, { color: colors.accent }]}>{def.name}</Text>
                <Pressable onPress={() => setExercises((prev) => prev.filter((x) => x.id !== ex.id))}>
                  <Trash2 size={17} color={colors.danger} />
                </Pressable>
              </View>

              <View style={styles.colHeadRow}>
                <Text style={[styles.colHead, { width: 34, color: colors.textTertiary }]}>
                  {t.active.setCol}
                </Text>
                {isDur ? (
                  <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>
                    {t.routine.timeHeader}
                  </Text>
                ) : (
                  <>
                    {showWeight && (
                      <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>
                        {t.routine.targetPrefix}{' '}
                        {def.trackingType === 'weighted_bodyweight'
                          ? `+${unit.toUpperCase()}`
                          : unit.toUpperCase()}
                      </Text>
                    )}
                    <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>
                      {t.routine.repRange}
                    </Text>
                  </>
                )}
                <View style={{ width: 28 }} />
              </View>

              {ex.sets.map((st, idx) => {
                const wDraft =
                  draftWeights[st.id] !== undefined
                    ? draftWeights[st.id]
                    : String(displayWeightNum(st.targetWeight, unit));
                const dDraft =
                  draftDurs[st.id] !== undefined
                    ? draftDurs[st.id]
                    : formatDurationInput(st.targetDurationSeconds ?? 60);

                return (
                  <View key={st.id} style={styles.setRow}>
                    <Pressable
                      onPress={() => cycleSetType(ex.id, st.id)}
                      style={[styles.typeBadge, { backgroundColor: colors.tertiarySurface }]}
                    >
                      <Text style={[styles.typeText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                        {st.setType === 'N' ? idx + 1 : st.setType}
                      </Text>
                    </Pressable>

                    {isDur ? (
                      <TextInput
                        value={dDraft}
                        onChangeText={(txt) => handleDurChange(ex.id, st.id, txt)}
                        placeholder="01:00"
                        placeholderTextColor={colors.placeholderText}
                        style={[
                          styles.cellInput,
                          TYPOGRAPHY.tabularNums,
                          { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                        ]}
                      />
                    ) : (
                      <>
                        {showWeight && (
                          <TextInput
                            value={wDraft}
                            keyboardType="decimal-pad"
                            onChangeText={(txt) => handleWeightChange(ex.id, st.id, txt)}
                            placeholder="0"
                            placeholderTextColor={colors.placeholderText}
                            style={[
                              styles.cellInput,
                              TYPOGRAPHY.tabularNums,
                              { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                            ]}
                          />
                        )}
                        <TextInput
                          value={st.targetRepRange}
                          placeholder="8-10"
                          placeholderTextColor={colors.placeholderText}
                          onChangeText={(txt) => handleRepRangeChange(ex.id, st.id, txt)}
                          style={[
                            styles.cellInput,
                            TYPOGRAPHY.tabularNums,
                            { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                          ]}
                        />
                      </>
                    )}

                    <Pressable
                      onPress={() => handleDeleteSet(ex.id, st.id)}
                      style={styles.delSetBtn}
                      accessibilityLabel={t.setType.remove}
                    >
                      <X size={15} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                );
              })}

              <AnimatedPressable
                haptic="light"
                onPress={() => handleAddSet(ex.id)}
                style={[styles.addSetBtn, { backgroundColor: colors.tertiarySurface }]}
              >
                <Plus size={14} color={colors.textPrimary} />
                <Text style={[styles.addSetText, { color: colors.textPrimary }]}>
                  {t.active.addSet}
                </Text>
              </AnimatedPressable>
            </GlassCard>
          );
        })}

        <AnimatedPressable
          haptic="light"
          onPress={() =>
            router.push({
              pathname: '/exercise-picker',
              params: { mode: 'multi', target: 'routine' },
            })
          }
          style={[styles.addExBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addExText}>{t.active.addExercise}</Text>
        </AnimatedPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topBtn: { padding: 6 },
  topTitle: { fontSize: 16, fontWeight: '700' },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADII.full },
  saveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', includeFontPadding: false },
  scroll: { padding: 16, gap: 12, paddingBottom: 40 },
  titleInput: {
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 17,
    fontWeight: '700',
  },
  tagsRow: { gap: 8 },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tagText: { fontSize: 13, fontWeight: '600' },
  exCard: { gap: 8 },
  exHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exName: { fontSize: 16, fontWeight: '700' },
  colHeadRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  colHead: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeBadge: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  typeText: { fontSize: 13, fontWeight: '700' },
  cellInput: { flex: 1, height: 34, borderRadius: 9, textAlign: 'center', fontSize: 14, fontWeight: '600' },
  delSetBtn: { width: 28, height: 34, alignItems: 'center', justifyContent: 'center' },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADII.input,
  },
  addSetText: { fontSize: 13, fontWeight: '600', includeFontPadding: false },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: RADII.input,
  },
  addExText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', includeFontPadding: false },
});
