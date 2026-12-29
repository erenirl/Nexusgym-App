import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2, X } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { EXERCISE_MAP } from '@/data/exercises';
import { RoutineExercise, SetType } from '@/types';
import { useTheme } from '@/theme/ThemeContext';
import { RADII, TYPOGRAPHY } from '@/theme/tokens';
import { createId } from '@/utils/formatters';
import { GlassCard } from '@/components/ui/GlassCard';
import { ExercisePickerModal } from '@/components/exercise/ExercisePickerModal';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

export default function RoutineEditorScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors } = useTheme();
  const routines = useAppStore((s) => s.routines);
  const customExercises = useAppStore((s) => s.customExercises);
  const saveRoutine = useAppStore((s) => s.saveRoutine);

  const existing = id ? routines.find((r) => r.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [splitTag, setSplitTag] = useState(existing?.splitTag ?? 'Push');
  const [exercises, setExercises] = useState<RoutineExercise[]>(existing?.exercises ?? []);
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleAddExercise = (exerciseId: string) => {
    const def =
      EXERCISE_MAP[exerciseId] ?? customExercises.find((e) => e.id === exerciseId);
    if (!def) return;
    setExercises((prev) => [
      ...prev,
      {
        id: createId('re'),
        exerciseId,
        restSeconds: def.defaultRestSeconds,
        notes: '',
        sets: [
          { id: createId('rs'), setType: 'N', targetWeight: def.isBodyweight ? 0 : 20, targetReps: 10, targetRepRange: '8-10' },
          { id: createId('rs'), setType: 'N', targetWeight: def.isBodyweight ? 0 : 20, targetReps: 10, targetRepRange: '8-10' },
          { id: createId('rs'), setType: 'N', targetWeight: def.isBodyweight ? 0 : 20, targetReps: 10, targetRepRange: '8-10' },
        ],
      },
    ]);
  };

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
              targetReps: last?.targetReps ?? 10,
              targetRepRange: last?.targetRepRange ?? '8-10',
            },
          ],
        };
      })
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
                const next = order[(order.indexOf(st.setType) + 1) % order.length];
                return { ...st, setType: next };
              }),
            }
      )
    );
  };

  const handleUpdateSet = (
    reId: string,
    setId: string,
    patch: { targetWeight?: number; targetRepRange?: string }
  ) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id !== reId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st) => (st.id === setId ? { ...st, ...patch } : st)),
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
          {existing ? 'Edit Routine' : 'New Routine'}
        </Text>
        <Pressable onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.accent }]}>
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Routine title (e.g. Push Day)"
          placeholderTextColor={colors.textTertiary}
          style={[styles.titleInput, { backgroundColor: colors.card, color: colors.textPrimary, borderColor: colors.border }]}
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
                  { backgroundColor: active ? colors.accent : colors.card, borderColor: colors.border },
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
          const def =
            EXERCISE_MAP[ex.exerciseId] ??
            customExercises.find((e) => e.id === ex.exerciseId);
          if (!def) return null;
          return (
            <GlassCard key={ex.id} style={styles.exCard}>
              <View style={styles.exHead}>
                <Text style={[styles.exName, { color: colors.accent }]}>{def.name}</Text>
                <Pressable onPress={() => setExercises((prev) => prev.filter((x) => x.id !== ex.id))}>
                  <Trash2 size={17} color={colors.danger} />
                </Pressable>
              </View>

              <View style={styles.colHeadRow}>
                <Text style={[styles.colHead, { width: 36, color: colors.textTertiary }]}>SET</Text>
                <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>TARGET KG</Text>
                <Text style={[styles.colHead, { flex: 1, color: colors.textTertiary }]}>REP RANGE</Text>
              </View>

              {ex.sets.map((st, idx) => (
                <View key={st.id} style={styles.setRow}>
                  <Pressable
                    onPress={() => cycleSetType(ex.id, st.id)}
                    style={[styles.typeBadge, { backgroundColor: colors.tertiarySurface }]}
                  >
                    <Text style={[styles.typeText, TYPOGRAPHY.tabularNums, { color: colors.textPrimary }]}>
                      {st.setType === 'N' ? idx + 1 : st.setType}
                    </Text>
                  </Pressable>
                  <TextInput
                    value={String(st.targetWeight)}
                    keyboardType="decimal-pad"
                    onChangeText={(txt) =>
                      handleUpdateSet(ex.id, st.id, { targetWeight: parseFloat(txt) || 0 })
                    }
                    style={[styles.cellInput, TYPOGRAPHY.tabularNums, { backgroundColor: colors.tertiarySurface, color: colors.textPrimary }]}
                  />
                  <TextInput
                    value={st.targetRepRange}
                    placeholder="8-10"
                    placeholderTextColor={colors.textTertiary}
                    onChangeText={(txt) =>
                      handleUpdateSet(ex.id, st.id, { targetRepRange: txt })
                    }
                    style={[styles.cellInput, TYPOGRAPHY.tabularNums, { backgroundColor: colors.tertiarySurface, color: colors.textPrimary }]}
                  />
                </View>
              ))}

              <Pressable
                onPress={() => handleAddSet(ex.id)}
                style={[styles.addSetBtn, { backgroundColor: colors.tertiarySurface }]}
              >
                <Plus size={14} color={colors.textPrimary} />
                <Text style={[styles.addSetText, { color: colors.textPrimary }]}>Add Set</Text>
              </Pressable>
            </GlassCard>
          );
        })}

        <Pressable
          onPress={() => setPickerOpen(true)}
          style={[styles.addExBtn, { backgroundColor: colors.accent }]}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addExText}>Add Exercise</Text>
        </Pressable>
      </ScrollView>

      <ExercisePickerModal
        visible={pickerOpen}
        onSelect={handleAddExercise}
        onClose={() => setPickerOpen(false)}
      />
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
  saveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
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
  tagChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.full, borderWidth: StyleSheet.hairlineWidth },
  tagText: { fontSize: 13, fontWeight: '600' },
  exCard: { gap: 8 },
  exHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exName: { fontSize: 16, fontWeight: '700' },
  colHeadRow: { flexDirection: 'row', gap: 8 },
  colHead: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeBadge: { width: 36, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  typeText: { fontSize: 13, fontWeight: '700' },
  cellInput: { flex: 1, height: 34, borderRadius: 9, textAlign: 'center', fontSize: 14, fontWeight: '600' },
  addSetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: RADII.input },
  addSetText: { fontSize: 13, fontWeight: '600' },
  addExBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14, borderRadius: RADII.input },
  addExText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
