import { useFocusEffect, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import type { Workout } from '@/db/types';
import { getCurrentWorkout, startWorkout } from '@/db/workouts';
import { colors, fonts, radius, spacing, type as t } from '@/theme';

export default function IndexScreen() {
  const [current, setCurrent] = useState<Workout | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Au retour de la séance, le bouton doit refléter l'état réel.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getCurrentWorkout()
        .then((w) => {
          if (alive) {
            setCurrent(w);
            setReady(true);
          }
        })
        .catch((e: unknown) => {
          if (alive) {
            setError(e instanceof Error ? e.message : String(e));
            setReady(true);
          }
        });
      return () => {
        alive = false;
      };
    }, []),
  );

  async function start() {
    try {
      const id = current ? current.id : await startWorkout('Séance');
      router.push({ pathname: '/workout/[id]', params: { id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <Screen title="Séance">
      {error ? <Text style={[t.body, { color: colors.danger }]}>{error}</Text> : null}

      {!ready ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <Pressable
          onPress={start}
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
      )}

      <View style={styles.sectionHeader}>
        <Text style={t.h2}>MES ROUTINES</Text>
      </View>
      <Text style={t.bodyMuted}>Les routines arrivent à l’étape suivante.</Text>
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
    marginTop: spacing.cardGap,
  },
});
