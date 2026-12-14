import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { deleteWorkout } from '@/db/workouts';
import {
  listWorkoutSummaries,
  workoutDaysInRange,
  type WorkoutExerciseSummary,
  type WorkoutSummary,
} from '@/db/history';
import {
  DAY_INITIALS,
  dayIndex,
  formatDate,
  formatDuration,
  formatKg,
  formatVolume,
  weekStart,
} from '@/format';
import { colors, radius, spacing, type as t } from '@/theme';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** `3 × 26 kg`, ou `4 × poids du corps` quand rien n'était chargé. */
function summarize(e: WorkoutExerciseSummary): string {
  return `${e.sets} × ${e.topWeight === null ? 'poids du corps' : `${formatKg(e.topWeight)} kg`}`;
}

function WeekStrip({ days }: { days: boolean[] }) {
  const count = days.filter(Boolean).length;
  return (
    <View
      style={styles.card}
      accessibilityLabel={`Cette semaine, ${count} séance${count > 1 ? 's' : ''}`}>
      <View style={styles.cardHead}>
        <Text style={t.label}>Cette semaine</Text>
        <Text style={styles.count}>
          {count} séance{count > 1 ? 's' : ''}
        </Text>
      </View>
      <View style={styles.days}>
        {DAY_INITIALS.map((initial, i) => (
          <View key={i} style={styles.day}>
            <Text style={styles.dayInitial}>{initial}</Text>
            <View style={[styles.dot, days[i] && styles.dotDone]}>
              {days[i] && <Icon name="check" color={colors.onAccent} size={16} strokeWidth={3} />}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function WorkoutCard({
  workout,
  onDelete,
}: {
  workout: WorkoutSummary;
  onDelete: () => void;
}) {
  return (
    <Pressable
      style={styles.card}
      onLongPress={onDelete}
      accessibilityRole="button"
      accessibilityLabel={`Séance ${workout.name} du ${formatDate(
        workout.startedAt,
      )}. Appui long pour supprimer.`}>
      <View style={styles.cardHead}>
        <Text style={styles.name}>{workout.name}</Text>
        <Text style={t.caption}>{formatDate(workout.startedAt)}</Text>
      </View>
      <Text style={t.caption}>
        {formatDuration(workout.endedAt - workout.startedAt)} ·{' '}
        {formatVolume(workout.volume)} de volume
      </Text>
      {workout.exercises.length > 0 && (
        <View style={styles.exercises}>
          {workout.exercises.map((e, i) => (
            <View key={i} style={styles.exerciseRow}>
              <Text style={[t.body, styles.exerciseName]} numberOfLines={1}>
                {e.name}
              </Text>
              <Text style={[t.bodyMuted, styles.exerciseSets]}>{summarize(e)}</Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

export default function HistoryScreen() {
  const [workouts, setWorkouts] = useState<WorkoutSummary[] | null>(null);
  const [days, setDays] = useState<boolean[]>(() => Array(7).fill(false));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    const start = weekStart();
    Promise.all([listWorkoutSummaries(), workoutDaysInRange(start, start + WEEK_MS)])
      .then(([list, dates]) => {
        const week = Array<boolean>(7).fill(false);
        for (const d of dates) week[dayIndex(d)] = true;
        setWorkouts(list);
        setDays(week);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  useFocusEffect(refresh);

  const confirmDelete = useCallback(
    (workout: WorkoutSummary) => {
      Alert.alert(
        'Supprimer cette séance ?',
        `« ${workout.name} » du ${formatDate(workout.startedAt)} sera définitivement perdue.`,
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Supprimer',
            style: 'destructive',
            onPress: () => {
              deleteWorkout(workout.id)
                .then(refresh)
                .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
            },
          },
        ],
      );
    },
    [refresh],
  );

  if (error) {
    return (
      <Screen title="Historique">
        <Text style={[t.body, { color: colors.danger }]}>{error}</Text>
      </Screen>
    );
  }

  if (!workouts) {
    return (
      <Screen title="Historique">
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  return (
    <Screen title="Historique">
      <FlatList
        data={workouts}
        keyExtractor={(w) => w.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<WeekStrip days={days} />}
        ListEmptyComponent={
          <Text style={t.bodyMuted}>
            Aucune séance terminée pour l’instant. Les séances apparaîtront ici dès que tu en
            auras terminé une.
          </Text>
        }
        renderItem={({ item }) => (
          <WorkoutCard workout={item} onDelete={() => confirmDelete(item)} />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.gap, gap: 18 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.card,
    padding: 16,
    gap: spacing.cardGap,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  count: { ...t.label, fontSize: 14, color: colors.accent },
  name: { ...t.cardTitle, fontSize: 17, flexShrink: 1, marginRight: 8 },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dayInitial: { ...t.caption, fontSize: 12, color: colors.textMuted },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.separator,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.accent },
  exercises: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.separator,
    paddingTop: 10,
  },
  exerciseRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  exerciseName: { flexShrink: 1 },
  exerciseSets: { flexShrink: 0 },
});
