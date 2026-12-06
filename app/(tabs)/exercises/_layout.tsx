import { Stack } from 'expo-router';

import { colors } from '@/theme';

/**
 * Pile interne à l'onglet : la fiche exercice garde la barre d'onglets,
 * comme dans la maquette.
 */
export default function ExercisesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
