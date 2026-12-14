/** Mise en forme fr-FR : virgule décimale, espace comme séparateur de milliers. */

const kg = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** `26,5` · `24` — sans l'unité. */
export const formatKg = (v: number): string => kg.format(v);

/** `1 040 kg` — volume d'une séance, arrondi au kilo. */
export const formatVolume = (v: number): string => `${whole.format(Math.round(v))} kg`;

/** `42 min` · `1 h 05` */
export function formatDuration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h} h ${String(m).padStart(2, '0')}`;
}

/** `1:12` — chrono de repos, toujours mm:ss. */
export function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** `ven. 4 déc.` */
export function formatDate(epochMs: number): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(epochMs));
}

/** `24 × 10` — résumé d'une série. */
export const formatSet = (weight: number, reps: number): string =>
  `${formatKg(weight)} × ${reps}`;

/** Minuit du lundi de la semaine contenant `now` (la semaine commence lundi en fr-FR). */
export function weekStart(now: number = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** 0 = lundi … 6 = dimanche. */
export const dayIndex = (epochMs: number): number => (new Date(epochMs).getDay() + 6) % 7;

/** Initiales des jours, de lundi à dimanche. */
export const DAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

/**
 * Normalise un texte pour comparer ou rechercher : insensible à la casse et
 * aux accents, « developpe » retrouve « Développé ».
 */
export const fold = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
