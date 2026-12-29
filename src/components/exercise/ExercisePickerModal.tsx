import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Globe, Search, X } from 'lucide-react-native';
import { EXERCISES } from '@/data/exercises';
import { ExerciseDefinition, MuscleGroup } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { ALL_MUSCLES, MUSCLE_LABELS, RADII } from '@/theme/tokens';
import { searchExerciseDbOnline } from '@/services/exerciseDb';
import { ExerciseVisual } from './ExerciseVisual';

interface ExercisePickerModalProps {
  visible: boolean;
  title?: string;
  onSelect: (exerciseId: string) => void;
  onClose: () => void;
}

export function ExercisePickerModal({
  visible,
  title = 'Add Exercise',
  onSelect,
  onClose,
}: ExercisePickerModalProps) {
  const { colors } = useTheme();
  const customExercises = useAppStore((s) => s.customExercises);
  const addCustomExercise = useAppStore((s) => s.addCustomExercise);

  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [onlineMode, setOnlineMode] = useState(false);
  const [onlineResults, setOnlineResults] = useState<ExerciseDefinition[]>([]);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const localLibrary = [...customExercises, ...EXERCISES];
  const filteredLocal = localLibrary.filter((ex) => {
    const matchesQuery =
      query.trim() === '' ||
      ex.name.toLowerCase().includes(query.toLowerCase()) ||
      ex.equipment.toLowerCase().includes(query.toLowerCase());
    const matchesMuscle =
      muscle === 'all' ||
      ex.primaryMuscles.includes(muscle) ||
      ex.secondaryMuscles.includes(muscle);
    return matchesQuery && matchesMuscle;
  });

  const handleOnlineSearch = async () => {
    if (query.trim().length < 2) return;
    setSearching(true);
    setErrorMsg(null);
    try {
      const results = await searchExerciseDbOnline(query, 15);
      setOnlineResults(results);
      if (results.length === 0) setErrorMsg('No matching ExerciseDB exercises found.');
    } catch {
      setErrorMsg('ExerciseDB is temporarily busy. Please try again in a moment.');
    } finally {
      setSearching(false);
    }
  };

  const displayed = onlineMode ? onlineResults : filteredLocal;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.secondarySurface }]}
          >
            <X size={18} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.modeRow}>
          <Pressable
            onPress={() => setOnlineMode(false)}
            style={[
              styles.modePill,
              { backgroundColor: !onlineMode ? colors.accent : colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modeText, { color: !onlineMode ? '#FFFFFF' : colors.textSecondary }]}>
              Library ({localLibrary.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setOnlineMode(true)}
            style={[
              styles.modePill,
              { backgroundColor: onlineMode ? colors.accent : colors.card, borderColor: colors.border },
            ]}
          >
            <Globe size={13} color={onlineMode ? '#FFFFFF' : colors.accent} />
            <Text style={[styles.modeText, { color: onlineMode ? '#FFFFFF' : colors.textSecondary }]}>
              Search Online (ExerciseDB)
            </Text>
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Search size={16} color={colors.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => onlineMode && handleOnlineSearch()}
              returnKeyType="search"
              placeholder={onlineMode ? 'e.g. cable fly, goblet squat...' : 'Search exercises or equipment...'}
              placeholderTextColor={colors.textTertiary}
              style={[styles.searchInput, { color: colors.textPrimary }]}
            />
          </View>
          {onlineMode && (
            <Pressable
              onPress={handleOnlineSearch}
              style={[styles.goBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.goText}>Search</Text>
            </Pressable>
          )}
        </View>

        {!onlineMode && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
            style={styles.chipsScroll}
          >
            {(['all', ...ALL_MUSCLES] as const).map((m) => {
              const active = muscle === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMuscle(m)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : colors.card,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {m === 'all' ? 'All' : MUSCLE_LABELS[m]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <ScrollView contentContainerStyle={styles.list}>
          {searching && (
            <View style={styles.centerNote}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[styles.noteText, { color: colors.textSecondary }]}>
                Searching ExerciseDB...
              </Text>
            </View>
          )}
          {!searching && errorMsg && (
            <Text style={[styles.noteText, { color: colors.textSecondary, textAlign: 'center', marginTop: 18 }]}>
              {errorMsg}
            </Text>
          )}
          {!searching && onlineMode && !errorMsg && onlineResults.length === 0 && (
            <Text style={[styles.noteText, { color: colors.textSecondary, textAlign: 'center', marginTop: 18 }]}>
              Type a movement name and tap Search to browse 1,500+ animated exercises.
            </Text>
          )}
          {!searching &&
            displayed.map((ex) => (
              <Pressable
                key={ex.id}
                onPress={() => {
                  if (onlineMode) addCustomExercise(ex);
                  onSelect(ex.id);
                  onClose();
                }}
                style={[
                  styles.row,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <ExerciseVisual exercise={ex} size="thumbnail" playing={false} />
                <View style={styles.meta}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>{ex.name}</Text>
                  <Text style={[styles.sub, { color: colors.textSecondary }]}>
                    {ex.equipment} · {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                  </Text>
                </View>
              </Pressable>
            ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 52 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 20, fontWeight: '700' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  modeRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 12 },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modeText: { fontSize: 12, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: 10 },
  searchBox: {
    flex: 1,
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 15 },
  goBtn: { paddingHorizontal: 14, borderRadius: RADII.input, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  chipsScroll: { maxHeight: 48, marginTop: 10 },
  chipsRow: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADII.full, borderWidth: StyleSheet.hairlineWidth },
  chipText: { fontSize: 12, fontWeight: '600' },
  list: { padding: 16, gap: 8, paddingBottom: 40 },
  centerNote: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  noteText: { fontSize: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: RADII.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  meta: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12 },
});
