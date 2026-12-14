import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MUSCLES, type Muscle } from '@/db/types';
import { colors, fonts, radius } from '@/theme';

/** Choix du muscle, partagé par le sélecteur d'exercices et l'onglet Exercices. */
export function MuscleChips({
  value,
  onChange,
}: {
  value: Muscle;
  onChange: (muscle: Muscle) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.chips}>
        {MUSCLES.map((m) => (
          <Pressable
            key={m}
            onPress={() => onChange(m)}
            style={[styles.chip, value === m && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityLabel={m}
            accessibilityState={{ selected: value === m }}>
            <Text style={[styles.chipText, value === m && styles.chipTextOn]}>{m}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  chip: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.separator,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  chipTextOn: { fontFamily: fonts.bold, color: colors.onAccent },
});
