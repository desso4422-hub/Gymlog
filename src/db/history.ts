import type { ScoredSet } from '@/stats';

import { getDb } from './index';
import { SQL_EST_1RM } from './sql';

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
