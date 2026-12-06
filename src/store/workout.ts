import * as Haptics from 'expo-haptics';
import { create } from 'zustand';

import { addExerciseToWorkout, addSet, deleteSet, getWorkout, renameWorkout, updateSet } from '@/db/workouts';
import { best1RMBefore, lastSessionSets } from '@/db/history';
import { DEFAULT_REST, getRestDuration, setRestDuration } from '@/db/settings';
import type { WorkoutDetail } from '@/db/workouts';
import { est1RM, isRecord, placeholderFor, volume, type ScoredSet } from '@/stats';

import { cancelRestEnd, scheduleRestEnd, vibrateRestEnd } from './rest';

type Rest = {
  /** Epoch ms de fin de repos, null quand aucun repos n'est en cours. */
  endsAt: number | null;
  notificationId: string | null;
};

type State = {
  workout: WorkoutDetail | null;
  loading: boolean;
  error: string | null;
  /** Séries de la séance précédente, par exerciseId : pré-remplissage. */
  previous: Record<string, ScoredSet[]>;
  /** Meilleur 1RM atteint avant cette séance, par exerciseId. */
  bests: Record<string, number | null>;
  /** Ids des séries ayant battu le record pendant cette séance. */
  records: Set<string>;
  rest: Rest;
  restDuration: number;

  load: (workoutId: string) => Promise<void>;
  clear: () => void;
  rename: (name: string) => Promise<void>;
  setValues: (setId: string, patch: { weight?: number | null; reps?: number | null }) => void;
  toggleDone: (setId: string) => Promise<void>;
  appendSet: (workoutExerciseId: string) => Promise<void>;
  removeSet: (setId: string) => Promise<void>;
  addExercises: (exerciseIds: string[]) => Promise<void>;
  /** Relit la durée de repos choisie dans les réglages. */
  loadRestDuration: () => Promise<void>;
  /** Change la durée par défaut et la retient. */
  saveRestDuration: (seconds: number) => Promise<number>;
  startRest: (seconds?: number) => Promise<void>;
  adjustRest: (delta: number) => Promise<void>;
  stopRest: () => Promise<void>;
};

/** Toutes les séries de la séance, à plat. */
const allSets = (w: WorkoutDetail | null) => (w ? w.exercises.flatMap((e) => e.sets) : []);

const findSet = (w: WorkoutDetail, setId: string) => {
  for (const e of w.exercises) {
    const s = e.sets.find((x) => x.id === setId);
    if (s) return { exercise: e, set: s };
  }
  return null;
};

export const useWorkout = create<State>((set, get) => ({
  workout: null,
  loading: false,
  error: null,
  previous: {},
  bests: {},
  records: new Set(),
  rest: { endsAt: null, notificationId: null },
  restDuration: DEFAULT_REST,

  async load(workoutId) {
    set({ loading: true, error: null });
    try {
      const workout = await getWorkout(workoutId);
      if (!workout) {
        set({ workout: null, loading: false, error: 'Séance introuvable.' });
        return;
      }
      await get().loadRestDuration();
      const ids = [...new Set(workout.exercises.map((e) => e.exerciseId))];
      const previous: Record<string, ScoredSet[]> = {};
      const bests: Record<string, number | null> = {};
      await Promise.all(
        ids.map(async (id) => {
          previous[id] = await lastSessionSets(id, workoutId);
          bests[id] = await best1RMBefore(id, workoutId);
        }),
      );
      set({ workout, previous, bests, loading: false });
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : String(e) });
    }
  },

  clear() {
    void cancelRestEnd(get().rest.notificationId);
    set({
      workout: null,
      previous: {},
      bests: {},
      records: new Set(),
      rest: { endsAt: null, notificationId: null },
      error: null,
    });
  },

  async rename(name) {
    const w = get().workout;
    if (!w) return;
    set({ workout: { ...w, name } });
    await renameWorkout(w.id, name);
  },

  /**
   * Saisie du poids ou des reps. On met à jour l'état local tout de suite
   * pour que le champ reste réactif, et on écrit en base sans attendre :
   * la séance doit survivre à un arrêt brutal de l'app.
   */
  setValues(setId, patch) {
    const w = get().workout;
    if (!w) return;
    set({
      workout: {
        ...w,
        exercises: w.exercises.map((e) => ({
          ...e,
          sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        })),
      },
    });
    void updateSet(setId, patch);
  },

  /**
   * Valide ou dévalide une série.
   * Valider une série vide reprend les valeurs de la séance précédente.
   * Les reps sont obligatoires : sans elles, rien ne se passe.
   */
  async toggleDone(setId) {
    const w = get().workout;
    if (!w) return;
    const found = findSet(w, setId);
    if (!found) return;
    const { exercise, set: s } = found;

    if (s.done) {
      set({
        workout: {
          ...w,
          exercises: w.exercises.map((e) => ({
            ...e,
            sets: e.sets.map((x) => (x.id === setId ? { ...x, done: false } : x)),
          })),
        },
      });
      const records = new Set(get().records);
      records.delete(setId);
      set({ records });
      await updateSet(setId, { done: false });
      return;
    }

    const fallback = placeholderFor(get().previous[exercise.exerciseId] ?? [], s.position);
    const weight = s.weight ?? fallback?.weight ?? null;
    const reps = s.reps ?? fallback?.reps ?? null;
    if (reps === null || reps <= 0) return;

    const previousBest = get().bests[exercise.exerciseId] ?? null;
    const record = weight !== null && isRecord(weight, reps, previousBest);

    const records = new Set(get().records);
    if (record) records.add(setId);

    // Le record courant devient la référence pour les séries suivantes.
    const score = weight !== null ? est1RM(weight, reps) : 0;
    const bests = { ...get().bests };
    if (score > 0 && (previousBest === null || score > previousBest)) {
      bests[exercise.exerciseId] = score;
    }

    set({
      workout: {
        ...w,
        exercises: w.exercises.map((e) => ({
          ...e,
          sets: e.sets.map((x) => (x.id === setId ? { ...x, weight, reps, done: true } : x)),
        })),
      },
      records,
      bests,
    });

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await updateSet(setId, { weight, reps, done: true });
    await get().startRest();
  },

  async appendSet(workoutExerciseId) {
    const w = get().workout;
    if (!w) return;
    await addSet(workoutExerciseId);
    await get().load(w.id);
  },

  async removeSet(setId) {
    const w = get().workout;
    if (!w) return;
    await deleteSet(setId);
    await get().load(w.id);
  },

  async addExercises(exerciseIds) {
    const w = get().workout;
    if (!w) return;
    for (const id of exerciseIds) {
      const weId = await addExerciseToWorkout(w.id, id);
      await addSet(weId);
    }
    await get().load(w.id);
  },

  async loadRestDuration() {
    // Un réglage illisible ne doit pas empêcher de s'entraîner.
    try {
      set({ restDuration: await getRestDuration() });
    } catch {
      set({ restDuration: DEFAULT_REST });
    }
  },

  async saveRestDuration(seconds) {
    const value = await setRestDuration(seconds);
    set({ restDuration: value });
    return value;
  },

  async startRest(seconds) {
    const duration = seconds ?? get().restDuration;
    await cancelRestEnd(get().rest.notificationId);
    const notificationId = await scheduleRestEnd(duration);
    set({ rest: { endsAt: Date.now() + duration * 1000, notificationId } });
  },

  /** −15 / +15 : replanifie la notification sur le temps restant. */
  async adjustRest(delta) {
    const { rest } = get();
    if (rest.endsAt === null) return;
    const endsAt = rest.endsAt + delta * 1000;
    const remaining = Math.round((endsAt - Date.now()) / 1000);
    await cancelRestEnd(rest.notificationId);
    if (remaining <= 0) {
      set({ rest: { endsAt: null, notificationId: null } });
      return;
    }
    const notificationId = await scheduleRestEnd(remaining);
    set({ rest: { endsAt, notificationId } });
  },

  async stopRest() {
    await cancelRestEnd(get().rest.notificationId);
    set({ rest: { endsAt: null, notificationId: null } });
  },
}));

/** Durée · séries · volume affichés dans l'en-tête. */
export function workoutTotals(w: WorkoutDetail | null, now: number) {
  const sets = allSets(w);
  return {
    elapsedMs: w ? now - w.startedAt : 0,
    doneSets: sets.filter((s) => s.done).length,
    volume: volume(sets),
  };
}

export { vibrateRestEnd };
