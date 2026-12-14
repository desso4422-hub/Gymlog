import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chart1RM } from '@/components/Chart1RM';
import { Icon } from '@/components/Icon';
import { getExercise } from '@/db/exercises';
import { exerciseHistory, type ExerciseSession } from '@/db/history';
import type { Exercise } from '@/db/types';
import { formatDate, formatKg } from '@/format';
import { best1RM, bestSet, maxWeight, type ScoredSet } from '@/stats';
import { colors, hitSize, radius, spacing, type as t } from '@/theme';

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

/** `26×10 · 26×9 · 26×8` */
const describeSets = (sets: ScoredSet[]): string =>
  sets.map((s) => `${formatKg(s.weight)}×${s.reps}`).join(' · ');

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sessions, setSessions] = useState<ExerciseSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([getExercise(id), exerciseHistory(id)])
      .then(([e, history]) => {
        setExercise(e);
        setSessions(history);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, [id]);

  const back = (
    <Pressable
      style={styles.back}
      accessibilityRole="button"
      accessibilityLabel="Retour aux exercices"
      onPress={() => router.back()}>
      <Icon name="chevronLeft" color={colors.textMuted} size={20} />
      <Text style={styles.backLabel}>Exercices</Text>
    </Pressable>
  );

  if (error || !sessions || !exercise) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.content}>
          {back}
          {error ? (
            <Text style={[t.body, { color: colors.danger }]}>{error}</Text>
          ) : (
            <ActivityIndicator color={colors.accent} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  // Séries de tout l'historique, pour les totaux ; la courbe va du plus
  // ancien au plus récent, alors que l'historique arrive dans l'autre sens.
  const allSets = sessions.flatMap((s) => s.sets);
  const best = bestSet(allSets);
  const curve = sessions.map((s) => best1RM(s.sets)).reverse();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {back}

        <View>
          <Text style={styles.title}>{exercise.name}</Text>
          <Text style={styles.muscle}>{exercise.muscle}</Text>
        </View>

        {sessions.length === 0 ? (
          <Text style={t.bodyMuted}>
            Aucune séance enregistrée pour cet exercice. Ajoute-le à une séance pour suivre ta
            progression.
          </Text>
        ) : (
          <>
            <View style={styles.tiles}>
              <Tile value={`${formatKg(maxWeight(allSets))} kg`} label="Charge max" />
              <Tile value={`${formatKg(best1RM(allSets))} kg`} label="1RM estimé" />
              <Tile
                value={best ? `${formatKg(best.weight * best.reps)} kg` : '—'}
                label="Meilleure série"
              />
            </View>

            <View style={styles.chartCard}>
              <Text style={t.caption}>1RM estimé par séance</Text>
              <Chart1RM
                values={curve}
                label={`Progression du 1RM estimé sur ${curve.length} séance${
                  curve.length > 1 ? 's' : ''
                }, de ${formatKg(Math.min(...curve))} à ${formatKg(Math.max(...curve))} kg`}
              />
            </View>

            <Text style={[t.h2, styles.sectionTitle]}>SÉANCES</Text>
            <View style={styles.sessions}>
              {sessions.map((s) => (
                <View key={s.workoutId} style={styles.session}>
                  <Text style={t.caption}>{formatDate(s.startedAt)}</Text>
                  <Text style={styles.sessionSets}>{describeSets(s.sets)}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: {
    paddingHorizontal: spacing.screenX,
    paddingBottom: spacing.gap,
    gap: 16,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, height: hitSize },
  backLabel: { ...t.label, color: colors.textMuted },
  title: { ...t.h1, fontSize: 26, letterSpacing: -0.3 },
  muscle: { ...t.bodyMuted, marginTop: 4 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  tileValue: { ...t.h1, fontSize: 19, letterSpacing: 0, color: colors.accent },
  tileLabel: { ...t.caption, fontSize: 12, marginTop: 4, textAlign: 'center' },
  chartCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.card,
    padding: 14,
    gap: 8,
  },
  sectionTitle: { marginTop: 4 },
  sessions: { gap: 8 },
  session: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  sessionSets: { ...t.body, fontSize: 15, marginTop: 4 },
});
