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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, ChevronRight, Globe, Search } from 'lucide-react-native';
import { EXERCISES } from '@/data/exercises';
import { ExerciseDefinition, MuscleGroup } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { ALL_MUSCLES, MUSCLE_LABELS, RADII } from '@/theme/tokens';
import { searchExerciseDbOnline } from '@/services/exerciseDb';
import { ExerciseVisual } from '@/components/exercise/ExerciseVisual';

export default function ExercisesLibraryScreen() {
  const router = useRouter();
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
    const matchQ =
      query.trim() === '' ||
      ex.name.toLowerCase().includes(query.toLowerCase()) ||
      ex.equipment.toLowerCase().includes(query.toLowerCase());
    const matchM =
      muscle === 'all' ||
      ex.primaryMuscles.includes(muscle) ||
      ex.secondaryMuscles.includes(muscle);
    return matchQ && matchM;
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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
          Exercises ({onlineMode ? onlineResults.length : filteredLocal.length})
        </Text>
        <View style={{ width: 34 }} />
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
            Local ({localLibrary.length})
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
            placeholder={onlineMode ? 'Search 1,500+ exercises...' : 'Search exercises...'}
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
        </View>
        {onlineMode && (
          <Pressable onPress={handleOnlineSearch} style={[styles.goBtn, { backgroundColor: colors.accent }]}>
            <Text style={styles.goText}>Go</Text>
          </Pressable>
        )}
      </View>

      {!onlineMode && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsRow}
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
                  {m === 'all' ? 'All' : MUSCLE_LABELS[m]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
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
            Enter a movement name (e.g. &quot;arnold press&quot;) and tap Go.
          </Text>
        )}
        {!searching &&
          displayed.map((ex) => (
            <Pressable
              key={ex.id}
              onPress={() => {
                if (onlineMode) addCustomExercise(ex);
                router.push({ pathname: '/exercise/[id]', params: { id: ex.id } });
              }}
              style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <ExerciseVisual exercise={ex} size="thumbnail" playing={false} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.textPrimary }]}>{ex.name}</Text>
                <Text style={[styles.sub, { color: colors.textSecondary }]}>
                  {ex.equipment} · {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
                </Text>
              </View>
              <ChevronRight size={17} color={colors.textTertiary} />
            </Pressable>
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { padding: 6 },
  topTitle: { fontSize: 17, fontWeight: '700' },
  modeRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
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
  searchRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16 },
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
  goBtn: { paddingHorizontal: 16, borderRadius: RADII.input, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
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
  name: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 1 },
});
