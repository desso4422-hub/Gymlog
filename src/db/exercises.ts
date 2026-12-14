import { fold } from '@/format';

import { getDb, newId } from './index';
import type { Exercise, Muscle } from './types';

type Row = { id: string; name: string; muscle: string; custom: number };

const toExercise = (r: Row): Exercise => ({
  id: r.id,
  name: r.name,
  muscle: r.muscle as Muscle,
  custom: r.custom === 1,
});

/** Tous les exercices, classés par muscle puis par nom. */
export async function listExercises(muscle?: Muscle): Promise<Exercise[]> {
  const db = await getDb();
  const rows = muscle
    ? await db.getAllAsync<Row>(
        'SELECT * FROM exercises WHERE muscle = ? ORDER BY name COLLATE NOCASE',
        muscle,
      )
    : await db.getAllAsync<Row>('SELECT * FROM exercises ORDER BY muscle, name COLLATE NOCASE');
  return rows.map(toExercise);
}

export async function getExercise(id: string): Promise<Exercise | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>('SELECT * FROM exercises WHERE id = ?', id);
  return row ? toExercise(row) : null;
}

/**
 * Crée un exercice personnel. Le nom est obligatoire et doit être nouveau :
 * un doublon à l'accent près éparpillerait l'historique sur deux exercices.
 */
export async function createExercise(name: string, muscle: Muscle): Promise<Exercise> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Le nom de l’exercice est obligatoire.');

  const db = await getDb();
  const existing = await db.getAllAsync<{ name: string }>('SELECT name FROM exercises');
  const clash = existing.find((e) => fold(e.name) === fold(trimmed));
  if (clash) {
    throw new Error(`« ${clash.name} » existe déjà dans ta liste.`);
  }

  const exercise: Exercise = { id: newId(), name: trimmed, muscle, custom: true };
  await db.runAsync(
    'INSERT INTO exercises (id, name, muscle, custom) VALUES (?, ?, ?, 1)',
    exercise.id,
    exercise.name,
    exercise.muscle,
  );
  return exercise;
}

/**
 * Supprime un exercice personnel.
 * Refusé s'il a déjà servi dans une séance : l'historique doit rester lisible.
 */
export async function deleteCustomExercise(id: string): Promise<void> {
  const db = await getDb();
  const used = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM workout_exercises WHERE exercise_id = ?',
    id,
  );
  if ((used?.n ?? 0) > 0) {
    throw new Error('Cet exercice est utilisé dans une séance : il ne peut pas être supprimé.');
  }
  await db.runAsync('DELETE FROM exercises WHERE id = ? AND custom = 1', id);
}
