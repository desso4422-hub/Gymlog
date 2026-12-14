import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { RoutineWithExercises } from '@/db/routines';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

type Props = {
  routine: RoutineWithExercises;
  onStart: () => void;
  onDelete: () => void;
};

/**
 * La carte n'est pas elle-même pressable : elle contient le bouton
 * « Démarrer », et imbriquer deux zones tactiles donne un bouton dans un
 * bouton. L'appui long de suppression est porté par l'en-tête seul.
 */
export function RoutineCard({ routine, onStart, onDelete }: Props) {
  const count = routine.exercises.length;

  return (
    <View style={styles.card}>
      <Pressable
        onLongPress={onDelete}
        style={styles.top}
        accessibilityRole="button"
        accessibilityLabel={`Routine ${routine.name}, ${count} exercice${count > 1 ? 's' : ''}. Appui long pour supprimer.`}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>
            {routine.name}
          </Text>
          <Text style={t.caption}>
            {count} exercice{count > 1 ? 's' : ''}
          </Text>
        </View>

        <Text style={t.bodyMuted}>
          {count > 0 ? routine.exercises.map((e) => e.name).join(' · ') : 'Aucun exercice.'}
        </Text>
      </Pressable>

      {count > 0 ? (
        <Pressable
          onPress={onStart}
          style={styles.start}
          accessibilityRole="button"
          accessibilityLabel={`Démarrer ${routine.name}`}>
          <Text style={styles.startText}>Démarrer</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.card,
    padding: 16,
    gap: spacing.cardGap,
  },
  top: { gap: spacing.cardGap },
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 18, color: colors.text },
  start: {
    height: hitSize,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
