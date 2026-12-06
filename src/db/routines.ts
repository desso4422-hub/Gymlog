import { getDb, newId } from './index';
import type { Routine } from './types';

export type RoutineWithExercises = Routine & {
  exercises: { exerciseId: string; name: string; sets: number }[];
};

/** Toutes les routines, avec leurs exercices dans l'ordre. */
export async function listRoutines(): Promise<RoutineWithExercises[]> {
  const db = await getDb();
  const routines = await db.getAllAsync<Routine>('SELECT * FROM routines ORDER BY name COLLATE NOCASE');
  if (routines.length === 0) return [];

  const items = await db.getAllAsync<{
    routine_id: string;
    exercise_id: string;
    name: string;
    sets: number;
  }>(
    `SELECT ri.routine_id, ri.exercise_id, e.name, ri.sets
     FROM routine_items ri
     JOIN exercises e ON e.id = ri.exercise_id
     ORDER BY ri.routine_id, ri.position`,
  );

  const byRoutine = new Map<string, RoutineWithExercises['exercises']>();
  for (const i of items) {
    const list = byRoutine.get(i.routine_id) ?? [];
    list.push({ exerciseId: i.exercise_id, name: i.name, sets: i.sets });
    byRoutine.set(i.routine_id, list);
  }

  return routines.map((r) => ({ ...r, exercises: byRoutine.get(r.id) ?? [] }));
}

/** Crée une routine. `exercises` est pris dans l'ordre donné. */
export async function createRoutine(
  name: string,
  exercises: { exerciseId: string; sets: number }[],
): Promise<string> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Le nom de la routine est obligatoire.');

  const db = await getDb();
  const id = newId();
  await db.withTransactionAsync(async () => {
    await db.runAsync('INSERT INTO routines (id, name) VALUES (?, ?)', id, trimmed);
    for (const [position, e] of exercises.entries()) {
      await db.runAsync(
        'INSERT INTO routine_items (id, routine_id, exercise_id, position, sets) VALUES (?, ?, ?, ?, ?)',
        newId(),
        id,
        e.exerciseId,
        position,
        e.sets,
      );
    }
  });
  return id;
}

export async function deleteRoutine(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM routines WHERE id = ?', id);
}
