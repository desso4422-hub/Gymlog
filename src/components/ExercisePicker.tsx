import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createExercise, listExercises } from '@/db/exercises';
import { MUSCLES, type Exercise, type Muscle } from '@/db/types';
import { colors, fonts, hitSize, radius, spacing, type as t } from '@/theme';

import { Icon } from './Icon';

/** Insensible à la casse et aux accents : « developpe » trouve « Développé ». */
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

type Props = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (exerciseIds: string[]) => void;
};

export function ExercisePicker({ visible, onClose, onConfirm }: Props) {
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [newMuscle, setNewMuscle] = useState<Muscle>(MUSCLES[0]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setSelected([]);
    setCreating(false);
    setError(null);
    listExercises()
      .then(setExercises)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [visible]);

  const sections = useMemo(() => {
    if (!exercises) return [];
    const needle = fold(query);
    const matching = needle ? exercises.filter((e) => fold(e.name).includes(needle)) : exercises;
    const groups = new Map<string, Exercise[]>();
    for (const e of matching) {
      const list = groups.get(e.muscle) ?? [];
      list.push(e);
      groups.set(e.muscle, list);
    }
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [exercises, query]);

  const exactMatch = useMemo(
    () => (exercises ?? []).some((e) => fold(e.name) === fold(query)),
    [exercises, query],
  );

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function create() {
    try {
      const created = await createExercise(query, newMuscle);
      setExercises((list) => [...(list ?? []), created]);
      setSelected((s) => [...s, created.id]);
      setQuery('');
      setCreating(false);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} transparent={false}>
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
            <Text style={styles.headerTitle}>Ajouter un exercice</Text>
            <Pressable
              onPress={() => onConfirm(selected)}
              disabled={selected.length === 0}
              style={[styles.confirm, selected.length === 0 && styles.confirmOff]}
              accessibilityRole="button"
              accessibilityLabel={`Ajouter ${selected.length} exercice${selected.length > 1 ? 's' : ''}`}>
              <Text style={styles.confirmText}>
                Ajouter{selected.length > 0 ? ` (${selected.length})` : ''}
              </Text>
            </Pressable>
          </View>

          <View style={styles.searchRow}>
            <Icon name="search" color={colors.textMuted} size={18} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Rechercher"
              placeholderTextColor={colors.textMuted}
              style={styles.search}
              autoCorrect={false}
              accessibilityLabel="Rechercher un exercice"
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {!exercises ? (
            <ActivityIndicator color={colors.accent} style={styles.loader} />
          ) : (
            <SectionList
              sections={sections}
              keyExtractor={(e) => e.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              stickySectionHeadersEnabled={false}
              renderSectionHeader={({ section }) => (
                <Text style={[t.h2, styles.sectionHeader]}>{section.title.toUpperCase()}</Text>
              )}
              renderItem={({ item }) => {
                const on = selected.includes(item.id);
                return (
                  <Pressable
                    onPress={() => toggle(item.id)}
                    style={[styles.row, on && styles.rowOn]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}>
                    <Text style={[t.label, on && styles.rowOnText]}>{item.name}</Text>
                    {on ? <Icon name="check" color={colors.accent} size={20} strokeWidth={3} /> : null}
                  </Pressable>
                );
              }}
              ListFooterComponent={
                query.trim().length > 0 && !exactMatch ? (
                  <View style={styles.create}>
                    {creating ? (
                      <>
                        <Text style={t.bodyMuted}>Muscle de « {query.trim()} »</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                          <View style={styles.chips}>
                            {MUSCLES.map((m) => (
                              <Pressable
                                key={m}
                                onPress={() => setNewMuscle(m)}
                                style={[styles.chip, newMuscle === m && styles.chipOn]}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: newMuscle === m }}>
                                <Text
                                  style={[styles.chipText, newMuscle === m && styles.chipTextOn]}>
                                  {m}
                                </Text>
                              </Pressable>
                            ))}
                          </View>
                        </ScrollView>
                        <Pressable onPress={create} style={styles.createButton}>
                          <Text style={styles.createButtonText}>Créer l’exercice</Text>
                        </Pressable>
                      </>
                    ) : (
                      <Pressable onPress={() => setCreating(true)} style={styles.createButton}>
                        <Text style={styles.createButtonText}>+ Créer « {query.trim()} »</Text>
                      </Pressable>
                    )}
                  </View>
                ) : undefined
              }
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.screenX - 8,
    paddingVertical: 8,
  },
  iconButton: { width: hitSize, height: hitSize, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: fonts.display, fontSize: 18, color: colors.text },
  confirm: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmOff: { opacity: 0.35 },
  confirmText: { fontFamily: fonts.bold, fontSize: 15, color: colors.onAccent },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: spacing.screenX,
    paddingHorizontal: 12,
    height: hitSize,
    borderRadius: radius.field,
    backgroundColor: colors.surfaceHigh,
  },
  search: { flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 15, padding: 0 },
  loader: { marginTop: spacing.gap },
  error: { ...t.body, color: colors.danger, paddingHorizontal: spacing.screenX, paddingTop: 8 },
  list: { paddingHorizontal: spacing.screenX, paddingBottom: spacing.gap, gap: 8 },
  sectionHeader: { marginTop: spacing.cardGap },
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
  rowOn: { backgroundColor: 'rgba(163, 230, 53, 0.12)' },
  rowOnText: { color: colors.accent },
  create: { gap: 10, marginTop: spacing.gap },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.accent },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  chipTextOn: { color: colors.onAccent },
  createButton: {
    height: hitSize,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.accent },
});
