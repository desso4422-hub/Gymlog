import type { ScoredSet } from '@/stats';

import { getDb } from './index';
import { SQL_EST_1RM, sqlWorkoutSummary } from './sql';

type Row = { weight: number; reps: number };

/**
 * Séries validées de la dernière séance où cet exercice a été fait,
 * dans l'ordre. Sert au pré-remplissage de la saisie.
 * `excludeWorkoutId` écarte la séance en cours.
 */
export async function lastSessionSets(
  exerciseId: string,
  excludeWorkoutId?: string,
): Promise<ScoredSet[]> {
  const db = await getDb();
  const last = await db.getFirstAsync<{ workout_id: string }>(
    `SELECT w.id AS workout_id
     FROM workouts w
     JOIN workout_exercises we ON we.workout_id = w.id
     JOIN sets s ON s.workout_exercise_id = we.id
     WHERE we.exercise_id = ?
       AND s.done = 1 AND s.weight IS NOT NULL AND s.reps IS NOT NULL
       AND (? IS NULL OR w.id != ?)
     ORDER BY w.started_at DESC
     LIMIT 1`,
    exerciseId,
    excludeWorkoutId ?? null,
    excludeWorkoutId ?? '',
  );
  if (!last) return [];

  const rows = await db.getAllAsync<Row>(
    `SELECT s.weight, s.reps
     FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE we.workout_id = ? AND we.exercise_id = ?
       AND s.done = 1 AND s.weight IS NOT NULL AND s.reps IS NOT NULL
     ORDER BY s.position`,
    last.workout_id,
    exerciseId,
  );
  return rows;
}

/**
 * Meilleur 1RM estimé atteint avant maintenant sur cet exercice.
 * null quand l'exercice n'a jamais été fait : rien ne doit s'afficher
 * comme record la toute première fois.
 *
 * Le calcul d'Epley est fait en SQL pour ne pas remonter tout l'historique.
 */
export async function best1RMBefore(
  exerciseId: string,
  excludeWorkoutId?: string,
): Promise<number | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ best: number | null }>(
    `SELECT MAX(${SQL_EST_1RM}) AS best
     FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE we.exercise_id = ?
       AND s.done = 1 AND s.weight > 0 AND s.reps > 0
       AND (? IS NULL OR we.workout_id != ?)`,
    exerciseId,
    excludeWorkoutId ?? null,
    excludeWorkoutId ?? '',
  );
  return row?.best ?? null;
}

export type ExerciseSession = {
  workoutId: string;
  startedAt: number;
  sets: ScoredSet[];
};

/**
 * Historique d'un exercice, de la séance la plus récente à la plus ancienne.
 * Alimente la fiche exercice et la courbe du 1RM.
 */
export async function exerciseHistory(
  exerciseId: string,
  limit = 30,
): Promise<ExerciseSession[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    workout_id: string;
    started_at: number;
    weight: number;
    reps: number;
  }>(
    `SELECT w.id AS workout_id, w.started_at, s.weight, s.reps
     FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     JOIN workouts w ON w.id = we.workout_id
     WHERE we.exercise_id = ?
       AND w.ended_at IS NOT NULL
       AND s.done = 1 AND s.weight IS NOT NULL AND s.reps IS NOT NULL
     ORDER BY w.started_at DESC, s.position`,
    exerciseId,
  );

  const sessions: ExerciseSession[] = [];
  for (const r of rows) {
    const current = sessions[sessions.length - 1];
    if (current && current.workoutId === r.workout_id) {
      current.sets.push({ weight: r.weight, reps: r.reps });
    } else {
      if (sessions.length === limit) break;
      sessions.push({
        workoutId: r.workout_id,
        startedAt: r.started_at,
        sets: [{ weight: r.weight, reps: r.reps }],
      });
    }
  }
  return sessions;
}

export type WorkoutExerciseSummary = {
  name: string;
  /** Séries validées. */
  sets: number;
  /** Charge la plus lourde de la séance, null si tout était au poids du corps. */
  topWeight: number | null;
};

export type WorkoutSummary = {
  id: string;
  name: string;
  startedAt: number;
  endedAt: number;
  volume: number;
  exercises: WorkoutExerciseSummary[];
};

/**
 * Séances terminées avec leur résumé, de la plus récente à la plus ancienne.
 * Deux requêtes seulement : les séances, puis une agrégation par exercice
 * pour toutes ces séances d'un coup.
 */
export async function listWorkoutSummaries(limit = 50): Promise<WorkoutSummary[]> {
  const db = await getDb();
  const workouts = await db.getAllAsync<{
    id: string;
    name: string;
    started_at: number;
    ended_at: number;
  }>(
    `SELECT id, name, started_at, ended_at
     FROM workouts
     WHERE ended_at IS NOT NULL
     ORDER BY started_at DESC
     LIMIT ?`,
    limit,
  );
  if (workouts.length === 0) return [];

  const ids = workouts.map((w) => w.id);
  const rows = await db.getAllAsync<{
    workout_id: string;
    name: string;
    n: number;
    top: number | null;
    vol: number | null;
  }>(sqlWorkoutSummary(ids.length), ...ids);

  const byWorkout = new Map<string, { volume: number; exercises: WorkoutExerciseSummary[] }>();
  for (const r of rows) {
    const entry = byWorkout.get(r.workout_id) ?? { volume: 0, exercises: [] };
    entry.volume += r.vol ?? 0;
    entry.exercises.push({ name: r.name, sets: r.n, topWeight: r.top });
    byWorkout.set(r.workout_id, entry);
  }

  return workouts.map((w) => {
    const entry = byWorkout.get(w.id);
    return {
      id: w.id,
      name: w.name,
      startedAt: w.started_at,
      endedAt: w.ended_at,
      volume: entry?.volume ?? 0,
      exercises: entry?.exercises ?? [],
    };
  });
}

/**
 * Dates de début des séances terminées dans l'intervalle `[from, to)`.
 * Alimente la bande de la semaine.
 */
export async function workoutDaysInRange(from: number, to: number): Promise<number[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ started_at: number }>(
    `SELECT started_at FROM workouts
     WHERE ended_at IS NOT NULL AND started_at >= ? AND started_at < ?
     ORDER BY started_at`,
    from,
    to,
  );
  return rows.map((r) => r.started_at);
}
