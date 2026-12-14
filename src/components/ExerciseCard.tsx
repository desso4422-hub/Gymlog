import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { WorkoutDetail } from '@/db/workouts';
import { placeholderFor, type ScoredSet } from '@/stats';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

import { Icon } from './Icon';
import { SetRow } from './SetRow';

type Exercise = WorkoutDetail['exercises'][number];

type Props = {
  exercise: Exercise;
  previous: ScoredSet[];
  records: Set<string>;
  onChangeSet: (setId: string, patch: { weight?: number | null; reps?: number | null }) => void;
  onToggleSet: (setId: string) => void;
  onDeleteSet: (setId: string) => void;
  onAddSet: () => void;
  onRemoveExercise: () => void;
};

export function ExerciseCard({
  exercise,
  previous,
  records,
  onChangeSet,
  onToggleSet,
  onDeleteSet,
  onAddSet,
  onRemoveExercise,
}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>
          {exercise.name}
        </Text>
        <Pressable
          onPress={onRemoveExercise}
          style={styles.more}
          accessibilityRole="button"
          accessibilityLabel={`Retirer ${exercise.name} de la séance`}>
          <Icon name="more" color={colors.textMuted} size={20} strokeWidth={2.5} />
        </Pressable>
      </View>

      <View style={styles.columns}>
        <Text style={[t.caption, styles.colIndex]}>#</Text>
        <Text style={[t.caption, styles.colPrevious]}>Précédent</Text>
        <Text style={[t.caption, styles.colInput]}>kg</Text>
        <Text style={[t.caption, styles.colInput]}>Reps</Text>
        <View style={styles.colCheck} />
      </View>

      {exercise.sets.map((s, i) => (
        <SetRow
          key={s.id}
          set={s}
          index={i}
          previous={placeholderFor(previous, i)}
          isRecord={records.has(s.id)}
          onChange={(patch) => onChangeSet(s.id, patch)}
          onToggle={() => onToggleSet(s.id)}
          onLongPress={() => onDeleteSet(s.id)}
        />
      ))}

      <Pressable
        onPress={onAddSet}
        style={styles.addSet}
        accessibilityRole="button"
        accessibilityLabel={`Ajouter une série à ${exercise.name}`}>
        <Text style={styles.addSetText}>+ Ajouter une série</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.card,
    padding: 14,
    gap: 4,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, color: colors.accent },
  more: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  columns: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  colIndex: { width: 18, textAlign: 'center' },
  colPrevious: { flex: 1 },
  colInput: { width: 62, textAlign: 'center' },
  colCheck: { width: hitSize },
  addSet: {
    height: hitSize,
    marginTop: spacing.cardGap - 4,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSetText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
