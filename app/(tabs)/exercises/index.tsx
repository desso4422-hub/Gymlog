import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { listExercises } from '@/db/exercises';
import type { Exercise } from '@/db/types';
import { colors, radius, spacing, type as t } from '@/theme';

type Section = { title: string; data: Exercise[] };

function groupByMuscle(exercises: Exercise[]): Section[] {
  const groups = new Map<string, Exercise[]>();
  for (const e of exercises) {
    const list = groups.get(e.muscle) ?? [];
    list.push(e);
    groups.set(e.muscle, list);
  }
  return [...groups].map(([title, data]) => ({ title, data }));
}

export default function ExercisesScreen() {
  const [sections, setSections] = useState<Section[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listExercises()
      .then((rows) => setSections(groupByMuscle(rows)))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  if (error) {
    return (
      <Screen title="Exercices">
        <Text style={[t.body, { color: colors.danger }]}>{error}</Text>
      </Screen>
    );
  }

  if (!sections) {
    return (
      <Screen title="Exercices">
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  return (
    <Screen title="Exercices">
      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text style={[t.h2, styles.header]}>{section.title.toUpperCase()}</Text>
        )}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            accessibilityRole="button"
            accessibilityLabel={`Fiche de ${item.name}`}
            onPress={() =>
              router.push({ pathname: '/exercises/[id]', params: { id: item.id } })
            }>
            <Text style={t.label}>{item.name}</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.gap, gap: 8 },
  header: { marginTop: spacing.cardGap },
  rowPressed: { backgroundColor: colors.surfaceHigh },
  row: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.field,
  },
});
