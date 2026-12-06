import { getDb, newId } from './index';
import type { Workout, WorkoutSet } from './types';

type WorkoutRow = { id: string; name: string; started_at: number; ended_at: number | null };
type SetRow = {
  id: string;
  workout_exercise_id: string;
  position: number;
  weight: number | null;
  reps: number | null;
  done: number;
};

const toWorkout = (r: WorkoutRow): Workout => ({
  id: r.id,
  name: r.name,
  startedAt: r.started_at,
  endedAt: r.ended_at,
});

const toSet = (r: SetRow): WorkoutSet => ({
  id: r.id,
  workoutExerciseId: r.workout_exercise_id,
  position: r.position,
  weight: r.weight,
  reps: r.reps,
  done: r.done === 1,
});

/** Séance d'un workout, exercices et séries dans l'ordre. */
export type WorkoutDetail = Workout & {
  exercises: {
    id: string;
    exerciseId: string;
    name: string;
    position: number;
    note: string | null;
    sets: WorkoutSet[];
  }[];
};

/** La séance en cours (`ended_at IS NULL`), s'il y en a une. */
export async function getCurrentWorkout(): Promise<Workout | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1',
  );
  return row ? toWorkout(row) : null;
}

export async function getWorkout(id: string): Promise<WorkoutDetail | null> {
  const db = await getDb();
  const w = await db.getFirstAsync<WorkoutRow>('SELECT * FROM workouts WHERE id = ?', id);
  if (!w) return null;

  const exercises = await db.getAllAsync<{
    id: string;
    exercise_id: string;
    name: string;
    position: number;
    note: string | null;
  }>(
    `SELECT we.id, we.exercise_id, e.name, we.position, we.note
     FROM workout_exercises we
     JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = ?
     ORDER BY we.position`,
    id,
  );

  const sets = await db.getAllAsync<SetRow>(
    `SELECT s.* FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE we.workout_id = ?
     ORDER BY s.position`,
    id,
  );

  const byExercise = new Map<string, WorkoutSet[]>();
  for (const s of sets) {
    const list = byExercise.get(s.workout_exercise_id) ?? [];
    list.push(toSet(s));
    byExercise.set(s.workout_exercise_id, list);
  }

  return {
    ...toWorkout(w),
    exercises: exercises.map((e) => ({
      id: e.id,
      exerciseId: e.exercise_id,
      name: e.name,
      position: e.position,
      note: e.note,
      sets: byExercise.get(e.id) ?? [],
    })),
  };
}

/** Démarre une séance vide, ou pré-remplie depuis une routine. */
export async function startWorkout(name: string, routineId?: string): Promise<string> {
  const db = await getDb();
  const id = newId();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO workouts (id, name, started_at, ended_at) VALUES (?, ?, ?, NULL)',
      id,
      name,
      Date.now(),
    );

    if (!routineId) return;

    const items = await db.getAllAsync<{ exercise_id: string; position: number; sets: number }>(
      'SELECT exercise_id, position, sets FROM routine_items WHERE routine_id = ? ORDER BY position',
      routineId,
    );
    for (const item of items) {
      const weId = newId();
      await db.runAsync(
        'INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note) VALUES (?, ?, ?, ?, NULL)',
        weId,
        id,
        item.exercise_id,
        item.position,
      );
      for (let p = 0; p < item.sets; p++) {
        await db.runAsync(
          'INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done) VALUES (?, ?, ?, NULL, NULL, 0)',
          newId(),
          weId,
          p,
        );
      }
    }
  });

  return id;
}

export async function renameWorkout(id: string, name: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE workouts SET name = ? WHERE id = ?', name.trim() || 'Séance', id);
}

export async function addExerciseToWorkout(
  workoutId: string,
  exerciseId: string,
): Promise<string> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ next: number }>(
    'SELECT COALESCE(MAX(position) + 1, 0) AS next FROM workout_exercises WHERE workout_id = ?',
    workoutId,
  );
  const id = newId();
  await db.runAsync(
    'INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note) VALUES (?, ?, ?, ?, NULL)',
    id,
    workoutId,
    exerciseId,
    row?.next ?? 0,
  );
  return id;
}

export async function removeExerciseFromWorkout(workoutExerciseId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM workout_exercises WHERE id = ?', workoutExerciseId);
}

export async function addSet(workoutExerciseId: string): Promise<string> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ next: number }>(
    'SELECT COALESCE(MAX(position) + 1, 0) AS next FROM sets WHERE workout_exercise_id = ?',
    workoutExerciseId,
  );
  const id = newId();
  await db.runAsync(
    'INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done) VALUES (?, ?, ?, NULL, NULL, 0)',
    id,
    workoutExerciseId,
    row?.next ?? 0,
  );
  return id;
}

/** Écriture immédiate : la séance doit survivre à un arrêt brutal de l'app. */
export async function updateSet(
  id: string,
  patch: { weight?: number | null; reps?: number | null; done?: boolean },
): Promise<void> {
  const fields: string[] = [];
  const values: (number | null)[] = [];

  if ('weight' in patch) {
    fields.push('weight = ?');
    values.push(patch.weight ?? null);
  }
  if ('reps' in patch) {
    fields.push('reps = ?');
    values.push(patch.reps ?? null);
  }
  if ('done' in patch) {
    fields.push('done = ?');
    values.push(patch.done ? 1 : 0);
  }
  if (fields.length === 0) return;

  const db = await getDb();
  await db.runAsync(`UPDATE sets SET ${fields.join(', ')} WHERE id = ?`, ...values, id);
}

export async function deleteSet(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM sets WHERE id = ?', id);
}

/**
 * Termine la séance : on jette les séries non validées et les exercices
 * devenus vides, puis on date la fin.
 */
export async function finishWorkout(id: string): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `DELETE FROM sets WHERE done = 0 AND workout_exercise_id IN
         (SELECT id FROM workout_exercises WHERE workout_id = ?)`,
      id,
    );
    await db.runAsync(
      `DELETE FROM workout_exercises
       WHERE workout_id = ?
         AND id NOT IN (SELECT DISTINCT workout_exercise_id FROM sets)`,
      id,
    );
    await db.runAsync('UPDATE workouts SET ended_at = ? WHERE id = ?', Date.now(), id);
  });
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM workouts WHERE id = ?', id);
}

/** Séances terminées, de la plus récente à la plus ancienne. */
export async function listFinishedWorkouts(limit = 50): Promise<Workout[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE ended_at IS NOT NULL ORDER BY started_at DESC LIMIT ?',
    limit,
  );
  return rows.map(toWorkout);
}
