import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { RoutineCard } from '@/components/RoutineCard';
import { Screen } from '@/components/Screen';
import { deleteRoutine, listRoutines, type RoutineWithExercises } from '@/db/routines';
import type { Workout } from '@/db/types';
import { deleteWorkout, getCurrentWorkout, startWorkout } from '@/db/workouts';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

export default function IndexScreen() {
  const [current, setCurrent] = useState<Workout | null>(null);
  const [routines, setRoutines] = useState<RoutineWithExercises[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [w, r] = await Promise.all([getCurrentWorkout(), listRoutines()]);
      setCurrent(w);
      setRoutines(r);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setRoutines([]);
    }
  }, []);

  // Au retour d'une séance ou d'une création de routine, l'écran doit
  // refléter l'état réel de la base.
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const open = (id: string) => router.push({ pathname: '/workout/[id]', params: { id } });

  async function startEmpty() {
    try {
      if (current) {
        open(current.id);
        return;
      }
      open(await startWorkout('Séance'));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  /**
   * Une seule séance peut être en cours : démarrer une routine alors qu'une
   * séance traîne laisserait deux séances non terminées en base.
   */
  function startRoutine(routine: RoutineWithExercises) {
    const go = async () => {
      try {
        open(await startWorkout(routine.name, routine.id));
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    };

    if (!current) {
      void go();
      return;
    }

    Alert.alert(
      'Une séance est déjà en cours',
      `« ${current.name} » n’est pas terminée.`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Reprendre celle-ci', onPress: () => open(current.id) },
        {
          text: 'Abandonner et démarrer',
          style: 'destructive',
          onPress: async () => {
            await deleteWorkout(current.id);
            setCurrent(null);
            await go();
          },
        },
      ],
    );
  }

  function confirmDelete(routine: RoutineWithExercises) {
    Alert.alert('Supprimer cette routine ?', `« ${routine.name} » sera supprimée.`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteRoutine(routine.id);
          await refresh();
        },
      },
    ]);
  }

  return (
    <Screen title="Séance">
      {error ? <Text style={[t.body, { color: colors.danger }]}>{error}</Text> : null}

      {routines === null ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <>
          <Pressable
            onPress={startEmpty}
            style={styles.primary}
            accessibilityRole="button"
            accessibilityLabel={
              current ? 'Reprendre la séance en cours' : 'Démarrer une séance vide'
            }>
            {current ? null : (
              <Icon name="plus" color={colors.onAccent} size={22} strokeWidth={2.2} />
            )}
            <Text style={styles.primaryText}>
              {current ? 'Reprendre la séance en cours' : 'Démarrer une séance vide'}
            </Text>
          </Pressable>

          <View style={styles.sectionHeader}>
            <Text style={t.h2}>MES ROUTINES</Text>
            <Pressable
              onPress={() => router.push('/routine/new')}
              style={styles.new}
              accessibilityRole="button"
              accessibilityLabel="Créer une routine">
              <Text style={styles.newText}>+ Nouvelle</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {routines.length === 0 ? (
              <Text style={t.bodyMuted}>
                Aucune routine. Crée-en une, ou enregistre une séance terminée comme routine.
              </Text>
            ) : (
              routines.map((r) => (
                <RoutineCard
                  key={r.id}
                  routine={r}
                  onStart={() => startRoutine(r)}
                  onDelete={() => confirmDelete(r)}
                />
              ))
            )}
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 56,
    borderRadius: radius.button,
    backgroundColor: colors.accent,
  },
  primaryText: { fontFamily: fonts.bold, fontSize: 17, color: colors.onAccent },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  new: { height: hitSize, justifyContent: 'center' },
  newText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accent },
  list: { gap: spacing.cardGap, paddingBottom: spacing.gap },
});
