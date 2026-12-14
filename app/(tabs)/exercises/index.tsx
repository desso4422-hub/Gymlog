import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { MuscleChips } from '@/components/MuscleChips';
import { Screen } from '@/components/Screen';
import { createExercise, deleteCustomExercise, listExercises } from '@/db/exercises';
import { MUSCLES, type Exercise, type Muscle } from '@/db/types';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

type Section = { title: string; data: Exercise[] };

function groupByMuscle(exercises: Exercise[]): Section[] {
  const groups = new Map<string, Exercise[]>();
  for (const e of exercises) {
    const list = groups.get(e.muscle) ?? [];
    list.push(e);
    groups.set(e.muscle, list);
  }
  return [...groups].map(([title, data]) => ({ title, data }));
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Saisie d'un exercice qui n'existe pas encore dans la liste. */
function NewExercise({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (exercise: Exercise) => void;
}) {
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<Muscle>(MUSCLES[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const created = await createExercise(name, muscle);
      setName('');
      setMuscle(MUSCLES[0]);
      setError(null);
      onCreated(created);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel="Fermer">
              <Icon name="close" color={colors.text} size={22} />
            </Pressable>
            <Text style={styles.headerTitle}>Nouvel exercice</Text>
          </View>

          <View style={styles.form}>
            <Text style={t.h2}>NOM</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Développé incliné haltères"
              placeholderTextColor={colors.textMuted}
              style={styles.field}
              autoFocus
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => {
                if (name.trim() !== '') void submit();
              }}
              accessibilityLabel="Nom de l’exercice"
            />

            <Text style={t.h2}>MUSCLE</Text>
            <MuscleChips value={muscle} onChange={setMuscle} />

            {error !== null && <Text style={[t.body, { color: colors.danger }]}>{error}</Text>}

            <Pressable
              onPress={submit}
              disabled={name.trim() === '' || busy}
              style={[styles.submit, (name.trim() === '' || busy) && styles.submitOff]}
              accessibilityRole="button"
              accessibilityLabel="Créer l’exercice">
              <Text style={styles.submitText}>Créer</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export default function ExercisesScreen() {
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(() => {
    listExercises()
      .then((rows) => {
        setExercises(rows);
        setError(null);
      })
      .catch((e: unknown) => setError(message(e)));
  }, []);

  useFocusEffect(refresh);

  const confirmDelete = useCallback(
    (exercise: Exercise) => {
      if (!exercise.custom) return;
      Alert.alert(
        'Supprimer cet exercice ?',
        `« ${exercise.name} » quittera ta liste. Les exercices livrés avec GymLog ne peuvent pas être supprimés.`,
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Supprimer',
            style: 'destructive',
            onPress: () => {
              deleteCustomExercise(exercise.id)
                .then(refresh)
                .catch((e: unknown) => setError(message(e)));
            },
          },
        ],
      );
    },
    [refresh],
  );

  if (error !== null && exercises === null) {
    return (
      <Screen title="Exercices">
        <Text style={[t.body, { color: colors.danger }]}>{error}</Text>
      </Screen>
    );
  }

  if (!exercises) {
    return (
      <Screen title="Exercices">
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  return (
    <Screen title="Exercices">
      <View style={styles.sectionHeader}>
        <Text style={t.h2}>{exercises.length} EXERCICES</Text>
        <Pressable
          onPress={() => setAdding(true)}
          style={styles.new}
          accessibilityRole="button"
          accessibilityLabel="Créer un exercice">
          <Text style={styles.newText}>+ Nouvel exercice</Text>
        </Pressable>
      </View>

      {error !== null && <Text style={[t.body, { color: colors.danger }]}>{error}</Text>}

      <SectionList
        sections={groupByMuscle(exercises)}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text style={[t.h2, styles.header2]}>{section.title.toUpperCase()}</Text>
        )}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            accessibilityRole="button"
            accessibilityLabel={
              item.custom
                ? `Fiche de ${item.name}, exercice personnel. Appui long pour supprimer.`
                : `Fiche de ${item.name}`
            }
            onLongPress={() => confirmDelete(item)}
            onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: item.id } })}>
            <Text style={[t.label, styles.rowName]} numberOfLines={1}>
              {item.name}
            </Text>
            {item.custom && <Text style={styles.badge}>à moi</Text>}
          </Pressable>
        )}
      />

      <NewExercise
        visible={adding}
        onClose={() => setAdding(false)}
        onCreated={(created) => {
          setAdding(false);
          refresh();
          router.push({ pathname: '/exercises/[id]', params: { id: created.id } });
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  new: { height: hitSize, justifyContent: 'center' },
  newText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accent },
  list: { paddingBottom: spacing.gap, gap: 8 },
  header2: { marginTop: spacing.cardGap },
  row: {
    minHeight: hitSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.field,
  },
  rowPressed: { backgroundColor: colors.surfaceHigh },
  rowName: { flexShrink: 1 },
  badge: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.accent,
    backgroundColor: 'rgba(255, 159, 28, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.screenX - 8,
    paddingVertical: 8,
  },
  iconButton: { width: hitSize, height: hitSize, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: fonts.display, fontSize: 18, color: colors.text },
  form: { paddingHorizontal: spacing.screenX, gap: spacing.cardGap },
  field: {
    height: hitSize + 6,
    paddingHorizontal: 14,
    borderRadius: radius.field,
    backgroundColor: colors.surfaceHigh,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  submit: {
    height: 52,
    borderRadius: radius.button,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.cardGap,
  },
  submitOff: { opacity: 0.35 },
  submitText: { fontFamily: fonts.bold, fontSize: 16, color: colors.onAccent },
});
