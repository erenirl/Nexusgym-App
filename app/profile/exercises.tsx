import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { ExerciseDefinition } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { ExerciseCatalogList } from '@/components/exercise/ExerciseCatalogList';

export default function ExercisesLibraryScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation();
  const addCustomExercise = useAppStore((s) => s.addCustomExercise);

  const handlePress = (ex: ExerciseDefinition, fromOnline: boolean) => {
    if (fromOnline) addCustomExercise(ex);
    router.push({ pathname: '/exercise/[id]', params: { id: ex.id } });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
          {t.profile.exercises}
        </Text>
        <View style={{ width: 34 }} />
      </View>

      <ExerciseCatalogList showChevron onPressExercise={handlePress} />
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
});
