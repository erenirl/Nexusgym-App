import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronRight, Globe, Search } from 'lucide-react-native';
import { EXERCISES } from '@/data/exercises';
import { ExerciseDefinition, MuscleGroup } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { ALL_MUSCLES, RADII } from '@/theme/tokens';
import { searchExerciseDbOnline } from '@/services/exerciseDb';
import { ExerciseVisual } from './ExerciseVisual';

interface ExerciseCatalogListProps {
  selectedIds?: string[];
  showChevron?: boolean;
  bottomInset?: number;
  onPressExercise: (exercise: ExerciseDefinition, fromOnline: boolean) => void;
}

export function ExerciseCatalogList({
  selectedIds = [],
  showChevron = false,
  bottomInset = 40,
  onPressExercise,
}: ExerciseCatalogListProps) {
  const { colors } = useTheme();
  const { t, muscleLabel, fmt } = useTranslation();
  const customExercises = useAppStore((s) => s.customExercises);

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
      if (results.length === 0) setErrorMsg(t.picker.noResults);
    } catch {
      setErrorMsg(t.picker.busyError);
    } finally {
      setSearching(false);
    }
  };

  const displayed = onlineMode ? onlineResults : filteredLocal;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.modeRow}>
        <Pressable
          onPress={() => setOnlineMode(false)}
          style={[
            styles.modePill,
            { backgroundColor: !onlineMode ? colors.accent : colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.modeText, { color: !onlineMode ? '#FFFFFF' : colors.textSecondary }]}>
            {fmt(t.picker.library, { n: localLibrary.length })}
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
            {t.picker.online}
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
            placeholder={onlineMode ? t.picker.searchOnline : t.picker.searchLocal}
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
        </View>
        {onlineMode && (
          <Pressable
            onPress={handleOnlineSearch}
            style={[styles.goBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.goText}>{t.common.go}</Text>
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
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textSecondary }]}>
                  {m === 'all' ? t.common.all : muscleLabel(m)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {searching && (
          <View style={styles.centerNote}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[styles.noteText, { color: colors.textSecondary }]}>
              {t.picker.searching}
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
            {t.picker.onlineHint}
          </Text>
        )}
        {!searching &&
          displayed.map((ex) => {
            const selected = selectedIds.includes(ex.id);
            return (
              <Pressable
                key={ex.id}
                onPress={() => onPressExercise(ex, onlineMode)}
                style={[
                  styles.row,
                  {
                    backgroundColor: selected ? colors.accentSoft : colors.card,
                    borderColor: selected ? colors.accent : colors.border,
                    borderLeftWidth: selected ? 4 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <ExerciseVisual exercise={ex} size="thumbnail" circular playing={false} />
                <View style={styles.meta}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>{ex.name}</Text>
                  <Text style={[styles.sub, { color: colors.textSecondary }]}>
                    {ex.equipment} · {ex.primaryMuscles.map(muscleLabel).join(', ')}
                  </Text>
                </View>
                {selected ? (
                  <View style={[styles.checkCircle, { backgroundColor: colors.accent }]}>
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                  </View>
                ) : showChevron ? (
                  <ChevronRight size={17} color={colors.textTertiary} />
                ) : null}
              </Pressable>
            );
          })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  modeRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 6 },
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
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15 },
  goBtn: { paddingHorizontal: 14, borderRadius: RADII.input, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  chipsScroll: { maxHeight: 48, marginTop: 10 },
  chipsRow: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADII.full, borderWidth: StyleSheet.hairlineWidth },
  chipText: { fontSize: 12, fontWeight: '600' },
  list: { padding: 16, gap: 8 },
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
  checkCircle: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
