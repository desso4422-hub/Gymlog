import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExercisePicker } from '@/components/ExercisePicker';
import { Icon } from '@/components/Icon';
import { getExercise } from '@/db/exercises';
import { createRoutine } from '@/db/routines';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

/** Nombre de séries proposé par défaut pour un exercice ajouté à une routine. */
const DEFAULT_SETS = 3;
const MAX_SETS = 10;

type Item = { exerciseId: string; name: string; sets: number };

export default function NewRoutineScreen() {
  const [name, setName] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [picker, setPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addExercises(ids: string[]) {
    setPicker(false);
    const added: Item[] = [];
    for (const id of ids) {
      if (items.some((i) => i.exerciseId === id)) continue;
      const e = await getExercise(id);
      if (e) added.push({ exerciseId: e.id, name: e.name, sets: DEFAULT_SETS });
    }
    setItems((list) => [...list, ...added]);
  }

  const setSets = (exerciseId: string, delta: number) =>
    setItems((list) =>
      list.map((i) =>
        i.exerciseId === exerciseId
          ? { ...i, sets: Math.min(MAX_SETS, Math.max(1, i.sets + delta)) }
          : i,
      ),
    );

  const remove = (exerciseId: string) =>
    setItems((list) => list.filter((i) => i.exerciseId !== exerciseId));

  async function save() {
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Nom manquant', 'Donne un nom à la routine.');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Routine vide', 'Ajoute au moins un exercice.');
      return;
    }
    setSaving(true);
    try {
      await createRoutine(
        trimmed,
        items.map((i) => ({ exerciseId: i.exerciseId, sets: i.sets })),
      );
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Annuler">
            <Icon name="chevronLeft" color={colors.text} size={24} />
          </Pressable>
          <Text style={styles.headerTitle}>Nouvelle routine</Text>
          <Pressable
            onPress={save}
            disabled={saving}
            style={[styles.save, saving && styles.saveOff]}
            accessibilityRole="button"
            accessibilityLabel="Enregistrer la routine">
            <Text style={styles.saveText}>Enregistrer</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {error ? <Text style={[t.body, { color: colors.danger }]}>{error}</Text> : null}

          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nom de la routine"
            placeholderTextColor={colors.textMuted}
            style={styles.name}
            accessibilityLabel="Nom de la routine"
          />

          {items.map((i) => (
            <View key={i.exerciseId} style={styles.item}>
              <Text style={[t.label, styles.itemName]} numberOfLines={2}>
                {i.name}
              </Text>

              <View style={styles.stepper}>
                <Pressable
                  onPress={() => setSets(i.exerciseId, -1)}
                  style={styles.stepperButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Retirer une série à ${i.name}`}>
                  <Text style={styles.stepperText}>−</Text>
                </Pressable>
                <Text style={styles.sets}>{i.sets}</Text>
                <Pressable
                  onPress={() => setSets(i.exerciseId, 1)}
                  style={styles.stepperButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Ajouter une série à ${i.name}`}>
                  <Text style={styles.stepperText}>+</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => remove(i.exerciseId)}
                style={styles.iconButton}
                accessibilityRole="button"
                accessibilityLabel={`Retirer ${i.name} de la routine`}>
                <Icon name="close" color={colors.textMuted} size={20} />
              </Pressable>
            </View>
          ))}

          <Pressable
            onPress={() => setPicker(true)}
            style={styles.add}
            accessibilityRole="button"
            accessibilityLabel="Ajouter un exercice à la routine">
            <Icon name="plus" color={colors.accent} size={20} strokeWidth={2.4} />
            <Text style={styles.addText}>Ajouter un exercice</Text>
          </Pressable>

          {items.length === 0 ? (
            <Text style={[t.bodyMuted, styles.hint]}>
              Les séries indiquées ici seront créées vides au démarrage de la séance.
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <ExercisePicker
        visible={picker}
        onClose={() => setPicker(false)}
        onConfirm={(ids) => void addExercises(ids)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.screenX - 12,
    paddingVertical: 8,
  },
  iconButton: { width: hitSize, height: hitSize, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: fonts.display, fontSize: 20, color: colors.text },
  save: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveOff: { opacity: 0.4 },
  saveText: { fontFamily: fonts.bold, fontSize: 15, color: colors.onAccent },
  body: { padding: spacing.screenX, gap: spacing.cardGap, paddingBottom: spacing.gap * 2 },
  name: {
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radius.field,
    backgroundColor: colors.surfaceHigh,
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 8,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
  },
  itemName: { flex: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: radius.field,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  sets: {
    width: 28,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
  },
  addText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.accent },
  hint: { textAlign: 'center' },
});
