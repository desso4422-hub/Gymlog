import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatTimer } from '@/format';
import { colors, fonts, hitSize, radius, spacing } from '@/theme';

type Props = {
  endsAt: number;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
  onElapsed: () => void;
};

/**
 * Barre de repos. Le chrono est dérivé de `endsAt`, jamais décrémenté :
 * il reste juste même si l'app a été mise en arrière-plan.
 */
export function RestBar({ endsAt, onAdjust, onSkip, onElapsed }: Props) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.round((endsAt - Date.now()) / 1000)),
  );
  const fired = useRef(false);

  useEffect(() => {
    fired.current = false;
    const tick = () => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !fired.current) {
        fired.current = true;
        onElapsed();
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [endsAt, onElapsed]);

  return (
    <View style={styles.bar}>
      <Text style={styles.timer}>{formatTimer(remaining)}</Text>
      <Text style={styles.label}>Repos</Text>
      <View style={styles.actions}>
        <Pressable
          onPress={() => onAdjust(-15)}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Retirer 15 secondes de repos">
          <Text style={styles.buttonText}>−15</Text>
        </Pressable>
        <Pressable
          onPress={() => onAdjust(15)}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Ajouter 15 secondes de repos">
          <Text style={styles.buttonText}>+15</Text>
        </Pressable>
        <Pressable
          onPress={onSkip}
          style={[styles.button, styles.skip]}
          accessibilityRole="button"
          accessibilityLabel="Passer le repos">
          <Text style={[styles.buttonText, styles.skipText]}>Passer</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.screenX,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.separator,
    backgroundColor: colors.tabBar,
  },
  timer: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  label: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: 8 },
  button: {
    minWidth: 52,
    height: hitSize,
    paddingHorizontal: 12,
    borderRadius: radius.buttonSm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  skip: { backgroundColor: colors.accent },
  skipText: { fontFamily: fonts.bold, color: colors.onAccent },
});
