import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseCard } from '@/components/ExerciseCard';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Icon } from '@/components/Icon';
import { RestBar } from '@/components/RestBar';
import { createRoutine } from '@/db/routines';
import { deleteWorkout, finishWorkout, removeExerciseFromWorkout } from '@/db/workouts';
import { formatDuration, formatVolume } from '@/format';
import { useWorkout, vibrateRestEnd, workoutTotals } from '@/store/workout';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    workout,
    loading,
    error,
    previous,
    records,
    rest,
    load,
    clear,
    rename,
    setValues,
    toggleDone,
    appendSet,
    removeSet,
    addExercises,
    adjustRest,
    stopRest,
  } = useWorkout();

  const [picker, setPicker] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // L'écran reste allumé pendant la séance.
  useKeepAwake();

  useEffect(() => {
    if (id) void load(id);
    return () => clear();
  }, [id, load, clear]);

  // L'en-tête affiche une durée qui avance : une seconde suffit.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const onRestElapsed = useCallback(() => {
    vibrateRestEnd();
    void stopRest();
  }, [stopRest]);

  async function removeExercise(workoutExerciseId: string, name: string) {
    Alert.alert('Retirer cet exercice ?', `${name} et ses séries seront supprimés.`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: async () => {
          await removeExerciseFromWorkout(workoutExerciseId);
          if (id) await load(id);
        },
      },
    ]);
  }

  function finish() {
    if (!workout) return;
    // `now` avance chaque seconde ; seule la durée en dépend, pas le résumé.
    const totals = workoutTotals(workout, now);

    if (totals.doneSets === 0) {
      Alert.alert('Aucune série validée', 'Veux-tu abandonner cette séance ?', [
        { text: 'Continuer la séance', style: 'cancel' },
        {
          text: 'Abandonner',
          style: 'destructive',
          onPress: async () => {
            await deleteWorkout(workout.id);
            router.back();
          },
        },
      ]);
      return;
    }

    Alert.alert(
      'Terminer la séance ?',
      `${totals.doneSets} série${totals.doneSets > 1 ? 's' : ''} · ${formatVolume(totals.volume)}\n\nLes séries non validées seront supprimées.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Terminer', onPress: () => void doFinish(false) },
        { text: 'Terminer et enregistrer la routine', onPress: () => void doFinish(true) },
      ],
    );
  }

  async function doFinish(asRoutine: boolean) {
    if (!workout) return;
    if (asRoutine) {
      const exercises = workout.exercises
        .filter((e) => e.sets.some((s) => s.done))
        .map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.filter((s) => s.done).length }));
      if (exercises.length > 0) {
        try {
          await createRoutine(workout.name, exercises);
        } catch {
          // Un nom de routine refusé ne doit pas empêcher de terminer.
        }
      }
    }
    await stopRest();
    await finishWorkout(workout.id);
    router.back();
  }

  if (loading || (!workout && !error)) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      </SafeAreaView>
    );
  }

  if (error || !workout) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={[t.body, { color: colors.danger }]}>{error ?? 'Séance introuvable.'}</Text>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>Retour</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const totals = workoutTotals(workout, now);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Réduire la séance">
          <Icon name="chevronDown" color={colors.text} size={24} />
        </Pressable>

        <View style={styles.headerMiddle}>
          <TextInput
            value={workout.name}
            onChangeText={(v) => void rename(v)}
            style={styles.name}
            accessibilityLabel="Nom de la séance"
          />
          <Text style={styles.totals}>
            {formatDuration(totals.elapsedMs)} · {totals.doneSets} série
            {totals.doneSets > 1 ? 's' : ''} · {formatVolume(totals.volume)}
          </Text>
        </View>

        <Pressable
          onPress={finish}
          style={styles.finish}
          accessibilityRole="button"
          accessibilityLabel="Terminer la séance">
          <Text style={styles.finishText}>Terminer</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {workout.exercises.map((e) => (
          <ExerciseCard
            key={e.id}
            exercise={e}
            previous={previous[e.exerciseId] ?? []}
            records={records}
            onChangeSet={setValues}
            onToggleSet={(setId) => void toggleDone(setId)}
            onDeleteSet={(setId) => void removeSet(setId)}
            onAddSet={() => void appendSet(e.id)}
            onRemoveExercise={() => void removeExercise(e.id, e.name)}
          />
        ))}

        <Pressable
          onPress={() => setPicker(true)}
          style={styles.addExercise}
          accessibilityRole="button"
          accessibilityLabel="Ajouter un exercice">
          <Icon name="plus" color={colors.accent} size={20} strokeWidth={2.4} />
          <Text style={styles.addExerciseText}>Ajouter un exercice</Text>
        </Pressable>

        {workout.exercises.length === 0 ? (
          <Text style={[t.bodyMuted, styles.empty]}>
            Aucun exercice pour l’instant. Ajoute le premier pour commencer.
          </Text>
        ) : null}
      </ScrollView>

      {rest.endsAt !== null ? (
        <RestBar
          endsAt={rest.endsAt}
          onAdjust={(d) => void adjustRest(d)}
          onSkip={() => void stopRest()}
          onElapsed={onRestElapsed}
        />
      ) : null}

      <ExercisePicker
        visible={picker}
        onClose={() => setPicker(false)}
        onConfirm={(ids) => {
          setPicker(false);
          void addExercises(ids);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  loader: { marginTop: spacing.gap },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.cardGap },
  back: {
    height: hitSize,
    paddingHorizontal: 20,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.screenX - 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.separator,
  },
  iconButton: { width: hitSize, height: hitSize, alignItems: 'center', justifyContent: 'center' },
  headerMiddle: { flex: 1 },
  name: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.text,
    padding: 0,
  },
  totals: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  finish: {
    height: hitSize,
    paddingHorizontal: 16,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishText: { fontFamily: fonts.bold, fontSize: 15, color: colors.onAccent },
  list: {
    padding: spacing.screenX,
    gap: spacing.cardGap,
    paddingBottom: spacing.gap * 2,
  },
  addExercise: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
  },
  addExerciseText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.accent },
  empty: { textAlign: 'center', paddingHorizontal: spacing.gap },
});
