import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatSet } from '@/format';
import { displayValue as display, parseReps, parseWeight } from '@/parse';
import type { ScoredSet } from '@/stats';
import type { WorkoutSet } from '@/db/types';
import { colors, fonts, hitSize, radius, type as t } from '@/theme';

import { Icon } from './Icon';

type Props = {
  set: WorkoutSet;
  index: number;
  previous: ScoredSet | null;
  isRecord: boolean;
  onChange: (patch: { weight?: number | null; reps?: number | null }) => void;
  onToggle: () => void;
  onLongPress: () => void;
};

function SetRowBase({ set, index, previous, isRecord, onChange, onToggle, onLongPress }: Props) {
  // Les champs gardent le texte tapé, parce que « 26, » n'est pas encore un
  // nombre. Ils doivent quand même suivre le store quand il écrit à notre
  // place : valider une série vide reprend les valeurs de la séance précédente.
  const [weight, setWeight] = useState(() => display(set.weight));
  const [reps, setReps] = useState(() => display(set.reps));
  const [mirrored, setMirrored] = useState({ weight: set.weight, reps: set.reps });

  if (mirrored.weight !== set.weight || mirrored.reps !== set.reps) {
    setMirrored({ weight: set.weight, reps: set.reps });
    setWeight(display(set.weight));
    setReps(display(set.reps));
  }

  return (
    <View style={[styles.row, set.done && styles.rowDone]}>
      <Text style={[styles.index, set.done && styles.indexDone]}>{index + 1}</Text>

      <View style={styles.previous}>
        <Text style={styles.previousText} numberOfLines={1}>
          {previous ? formatSet(previous.weight, previous.reps) : '—'}
        </Text>
        {isRecord ? (
          <View style={styles.record}>
            <Icon name="trophy" color={colors.accent} size={14} strokeWidth={2} />
            <Text style={styles.recordText}>Record</Text>
          </View>
        ) : null}
      </View>

      <TextInput
        value={weight}
        onChangeText={(v) => {
          setWeight(v);
          onChange({ weight: parseWeight(v) });
        }}
        placeholder={previous ? display(previous.weight) : '—'}
        placeholderTextColor={colors.textMuted}
        keyboardType="decimal-pad"
        inputMode="decimal"
        style={styles.input}
        accessibilityLabel={`Poids de la série ${index + 1}, en kilos`}
      />

      <TextInput
        value={reps}
        onChangeText={(v) => {
          setReps(v);
          onChange({ reps: parseReps(v) });
        }}
        placeholder={previous ? String(previous.reps) : '—'}
        placeholderTextColor={colors.textMuted}
        keyboardType="number-pad"
        inputMode="numeric"
        style={styles.input}
        accessibilityLabel={`Répétitions de la série ${index + 1}`}
      />

      <Pressable
        onPress={onToggle}
        onLongPress={onLongPress}
        style={[styles.check, set.done && styles.checkDone]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.done }}
        accessibilityLabel={`Valider la série ${index + 1}`}>
        <Icon
          name="check"
          color={set.done ? colors.onAccent : colors.textMuted}
          size={22}
          strokeWidth={3}
        />
      </Pressable>
    </View>
  );
}

export const SetRow = memo(SetRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: radius.field,
  },
  // Teinte verte très basse sur les séries validées, comme la maquette.
  rowDone: { backgroundColor: 'rgba(163, 230, 53, 0.09)' },
  index: { ...t.caption, width: 18, textAlign: 'center' },
  indexDone: { color: colors.text },
  previous: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  previousText: { ...t.caption, flexShrink: 1 },
  record: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  recordText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.accent },
  input: {
    width: 62,
    height: hitSize,
    borderRadius: radius.field,
    backgroundColor: colors.surfaceHigh,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
    textAlign: 'center',
    padding: 0,
  },
  check: {
    width: hitSize,
    height: hitSize,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.accent },
});
