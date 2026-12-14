import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { backupFileName, parseBackup } from '@/backup';
import { eraseAll, exportData, importBackup } from '@/db/backup';
import { MAX_REST, MIN_REST, REST_STEP, getRestDuration } from '@/db/settings';
import { formatTimer } from '@/format';
import { useWorkout } from '@/store/workout';
import { colors, hitSize, radius, spacing, type as t } from '@/theme';

type Status = { kind: 'ok' | 'error'; text: string } | null;

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** expo-file-system n'existe pas dans le navigateur : on le dit plutôt que d'échouer. */
const WEB_ONLY: Status = {
  kind: 'error',
  text: 'L’export et l’import ne fonctionnent que dans l’application installée, pas dans le navigateur.',
};

function Row({
  label,
  hint,
  danger,
  onPress,
  disabled,
}: {
  label: string;
  hint?: string;
  danger?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed, disabled && styles.dim]}>
      <View style={styles.rowText}>
        <Text style={[t.label, danger && { color: colors.danger }]}>{label}</Text>
        {hint !== undefined && <Text style={t.caption}>{hint}</Text>}
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const saveRestDuration = useWorkout((s) => s.saveRestDuration);
  const [rest, setRest] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  // La confirmation est en ligne : Alert ne s'affiche pas partout, et une
  // suppression définitive ne doit jamais partir sur un seul appui.
  const [confirmErase, setConfirmErase] = useState(false);

  useEffect(() => {
    getRestDuration()
      .then(setRest)
      .catch((e: unknown) => setStatus({ kind: 'error', text: message(e) }));
  }, []);

  async function adjust(delta: number) {
    if (rest === null) return;
    const next = Math.min(MAX_REST, Math.max(MIN_REST, rest + delta));
    setRest(next);
    await saveRestDuration(next);
  }

  async function run(job: () => Promise<Status>) {
    setBusy(true);
    setStatus(null);
    try {
      setStatus(await job());
    } catch (e) {
      setStatus({ kind: 'error', text: message(e) });
    } finally {
      setBusy(false);
    }
  }

  const exportJson = () =>
    run(async () => {
      if (Platform.OS === 'web') return WEB_ONLY;

      const data = await exportData();
      const file = new File(Paths.cache, backupFileName());
      file.create({ overwrite: true });
      await file.write(JSON.stringify(data, null, 2));

      if (!(await Sharing.isAvailableAsync())) {
        return { kind: 'error', text: `Le partage n’est pas disponible ici. Fichier écrit dans ${file.uri}` };
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: 'Exporter mes données GymLog',
        UTI: 'public.json',
      });
      const total = data.workouts.length;
      return {
        kind: 'ok',
        text: `${total} séance${total > 1 ? 's' : ''}, ${data.routines.length} routine${
          data.routines.length > 1 ? 's' : ''
        } et ${data.exercises.length} exercices exportés.`,
      };
    });

  const importJson = () =>
    run(async () => {
      if (Platform.OS === 'web') return WEB_ONLY;

      const picked = await File.pickFileAsync({ mimeTypes: ['application/json'] });
      if (picked.canceled) return null;

      const backup = parseBackup(JSON.parse(await picked.result.text()));
      const report = await importBackup(backup);
      // La séance en cours peut avoir changé sous nos pieds.
      useWorkout.getState().clear();

      const skipped =
        report.skipped > 0
          ? ` ${report.skipped} entrée${report.skipped > 1 ? 's' : ''} écartée${
              report.skipped > 1 ? 's' : ''
            } faute d’exercice connu.`
          : '';
      return {
        kind: 'ok',
        text: `${report.exercises} exercices, ${report.routines} routines et ${report.workouts} séances importés.${skipped}`,
      };
    });

  const erase = () =>
    run(async () => {
      await eraseAll();
      useWorkout.getState().clear();
      setConfirmErase(false);
      setRest(await getRestDuration());
      return { kind: 'ok', text: 'Toutes les données ont été effacées.' };
    });

  return (
    <Screen title="Réglages">
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={t.h2}>REPOS</Text>
        <View style={styles.card}>
          <View style={styles.restRow}>
            <View style={styles.rowText}>
              <Text style={t.label}>Durée par défaut</Text>
              <Text style={t.caption}>Entre {MIN_REST} s et {MAX_REST / 60} min</Text>
            </View>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Réduire de ${REST_STEP} secondes`}
                disabled={rest === null || rest <= MIN_REST}
                onPress={() => adjust(-REST_STEP)}
                style={({ pressed }) => [styles.step, pressed && styles.rowPressed]}>
                <Text style={styles.stepLabel}>−</Text>
              </Pressable>
              <Text style={styles.restValue}>{rest === null ? '—' : formatTimer(rest)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Augmenter de ${REST_STEP} secondes`}
                disabled={rest === null || rest >= MAX_REST}
                onPress={() => adjust(REST_STEP)}
                style={({ pressed }) => [styles.step, pressed && styles.rowPressed]}>
                <Icon name="plus" color={colors.text} size={18} />
              </Pressable>
            </View>
          </View>
        </View>

        <Text style={t.h2}>DONNÉES</Text>
        <View style={styles.card}>
          <Row
            label="Exporter mes données"
            hint="Un fichier JSON à garder ou à envoyer"
            disabled={busy}
            onPress={exportJson}
          />
          <View style={styles.separator} />
          <Row
            label="Importer un fichier"
            hint="Fusionne sans rien supprimer"
            disabled={busy}
            onPress={importJson}
          />
        </View>

        <View style={styles.card}>
          {confirmErase ? (
            <>
              <Text style={[t.body, styles.warning]}>
                Séances, routines et exercices personnels seront perdus. Cette action est
                définitive.
              </Text>
              <View style={styles.separator} />
              <Row label="Confirmer la suppression" danger disabled={busy} onPress={erase} />
              <View style={styles.separator} />
              <Row label="Annuler" disabled={busy} onPress={() => setConfirmErase(false)} />
            </>
          ) : (
            <Row
              label="Tout effacer"
              hint="Remet l’application à neuf"
              danger
              disabled={busy}
              onPress={() => setConfirmErase(true)}
            />
          )}
        </View>

        {busy && <ActivityIndicator color={colors.accent} />}
        {status !== null && (
          <Text
            style={[t.body, status.kind === 'error' ? { color: colors.danger } : styles.ok]}
            accessibilityLiveRegion="polite">
            {status.text}
          </Text>
        )}

        <Text style={[t.caption, styles.version]}>
          GymLog {Constants.expoConfig?.version ?? ''} · {Platform.OS}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.gap, gap: spacing.cardGap },
  card: { backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.separator, borderRadius: radius.card, overflow: 'hidden' },
  row: { minHeight: 56, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  rowPressed: { backgroundColor: colors.surfaceHigh },
  rowText: { gap: 2, flexShrink: 1 },
  dim: { opacity: 0.45 },
  separator: { height: 1, backgroundColor: colors.separator, marginHorizontal: 16 },
  restRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  step: {
    width: hitSize,
    height: hitSize,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { ...t.label, fontSize: 20, lineHeight: 22, color: colors.text },
  restValue: {
    ...t.h1,
    fontSize: 20,
    letterSpacing: 0,
    color: colors.accent,
    minWidth: 58,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  warning: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4, color: colors.textMuted },
  ok: { color: colors.accent },
  version: { marginTop: spacing.cardGap, textAlign: 'center' },
});
