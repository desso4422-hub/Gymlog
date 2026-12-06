import { BACKUP_APP, BACKUP_VERSION, type Backup } from '@/backup';

import { getDb, newId } from './index';
import { seedExercises } from './seed';
import type { Muscle } from './types';

/** Lit toute la base dans la structure d'échange. */
export async function exportData(): Promise<Backup> {
  const db = await getDb();

  const exercises = await db.getAllAsync<{
    id: string;
    name: string;
    muscle: string;
    custom: number;
  }>('SELECT id, name, muscle, custom FROM exercises ORDER BY muscle, name');

  const routines = await db.getAllAsync<{ id: string; name: string }>(
    'SELECT id, name FROM routines ORDER BY name',
  );
  const routineItems = await db.getAllAsync<{
    routine_id: string;
    exercise_id: string;
    position: number;
    sets: number;
  }>('SELECT routine_id, exercise_id, position, sets FROM routine_items ORDER BY position');

  const workouts = await db.getAllAsync<{
    id: string;
    name: string;
    started_at: number;
    ended_at: number | null;
  }>('SELECT id, name, started_at, ended_at FROM workouts ORDER BY started_at');
  const workoutExercises = await db.getAllAsync<{
    id: string;
    workout_id: string;
    exercise_id: string;
    position: number;
    note: string | null;
  }>(
    'SELECT id, workout_id, exercise_id, position, note FROM workout_exercises ORDER BY position',
  );
  const sets = await db.getAllAsync<{
    workout_exercise_id: string;
    position: number;
    weight: number | null;
    reps: number | null;
    done: number;
  }>(
    'SELECT workout_exercise_id, position, weight, reps, done FROM sets ORDER BY position',
  );

  const setsByExercise = new Map<string, typeof sets>();
  for (const s of sets) {
    const list = setsByExercise.get(s.workout_exercise_id) ?? [];
    list.push(s);
    setsByExercise.set(s.workout_exercise_id, list);
  }

  const exercisesByWorkout = new Map<string, typeof workoutExercises>();
  for (const e of workoutExercises) {
    const list = exercisesByWorkout.get(e.workout_id) ?? [];
    list.push(e);
    exercisesByWorkout.set(e.workout_id, list);
  }

  const itemsByRoutine = new Map<string, typeof routineItems>();
  for (const i of routineItems) {
    const list = itemsByRoutine.get(i.routine_id) ?? [];
    list.push(i);
    itemsByRoutine.set(i.routine_id, list);
  }

  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exercises: exercises.map((e) => ({
      id: e.id,
      name: e.name,
      muscle: e.muscle as Muscle,
      custom: e.custom === 1,
    })),
    routines: routines.map((r) => ({
      id: r.id,
      name: r.name,
      items: (itemsByRoutine.get(r.id) ?? []).map((i) => ({
        exerciseId: i.exercise_id,
        position: i.position,
        sets: i.sets,
      })),
    })),
    workouts: workouts.map((w) => ({
      id: w.id,
      name: w.name,
      startedAt: w.started_at,
      endedAt: w.ended_at,
      exercises: (exercisesByWorkout.get(w.id) ?? []).map((e) => ({
        exerciseId: e.exercise_id,
        position: e.position,
        note: e.note,
        sets: (setsByExercise.get(e.id) ?? []).map((s) => ({
          position: s.position,
          weight: s.weight,
          reps: s.reps,
          done: s.done === 1,
        })),
      })),
    })),
  };
}

export type ImportReport = {
  exercises: number;
  routines: number;
  workouts: number;
  /** Routines et séances écartées parce qu'un exercice manquait. */
  skipped: number;
};

/**
 * Fusionne un export dans la base : ce qui existe déjà est mis à jour,
 * le reste est ajouté. Rien n'est supprimé.
 *
 * Les enfants (séries, exercices d'une séance, lignes d'une routine) sont
 * réécrits en bloc : ils n'ont pas d'identité propre hors de leur parent.
 */
export async function importBackup(backup: Backup): Promise<ImportReport> {
  const db = await getDb();
  const report: ImportReport = { exercises: 0, routines: 0, workouts: 0, skipped: 0 };

  await db.withTransactionAsync(async () => {
    for (const e of backup.exercises) {
      await db.runAsync(
        `INSERT INTO exercises (id, name, muscle, custom) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, muscle = excluded.muscle`,
        e.id,
        e.name,
        e.muscle,
        e.custom ? 1 : 0,
      );
      report.exercises++;
    }

    // Un exercice inconnu ferait échouer la clé étrangère : on écarte la
    // routine ou la séance qui s'y réfère plutôt que de perdre tout le fichier.
    const known = new Set(
      (await db.getAllAsync<{ id: string }>('SELECT id FROM exercises')).map((r) => r.id),
    );

    for (const r of backup.routines) {
      if (r.items.some((i) => !known.has(i.exerciseId))) {
        report.skipped++;
        continue;
      }
      await db.runAsync(
        `INSERT INTO routines (id, name) VALUES (?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name`,
        r.id,
        r.name,
      );
      await db.runAsync('DELETE FROM routine_items WHERE routine_id = ?', r.id);
      for (const i of r.items) {
        await db.runAsync(
          'INSERT INTO routine_items (id, routine_id, exercise_id, position, sets) VALUES (?, ?, ?, ?, ?)',
          newId(),
          r.id,
          i.exerciseId,
          i.position,
          i.sets,
        );
      }
      report.routines++;
    }

    for (const w of backup.workouts) {
      if (w.exercises.some((e) => !known.has(e.exerciseId))) {
        report.skipped++;
        continue;
      }
      await db.runAsync(
        `INSERT INTO workouts (id, name, started_at, ended_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name,
           started_at = excluded.started_at, ended_at = excluded.ended_at`,
        w.id,
        w.name,
        w.startedAt,
        w.endedAt,
      );
      await db.runAsync('DELETE FROM workout_exercises WHERE workout_id = ?', w.id);
      for (const e of w.exercises) {
        const weId = newId();
        await db.runAsync(
          'INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note) VALUES (?, ?, ?, ?, ?)',
          weId,
          w.id,
          e.exerciseId,
          e.position,
          e.note,
        );
        for (const s of e.sets) {
          await db.runAsync(
            'INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done) VALUES (?, ?, ?, ?, ?, ?)',
            newId(),
            weId,
            s.position,
            s.weight,
            s.reps,
            s.done ? 1 : 0,
          );
        }
      }
      report.workouts++;
    }
  });

  return report;
}

/**
 * Efface les données et remet les exercices livrés.
 * Le schéma et sa version ne bougent pas : inutile de rouvrir la base.
 */
export async function eraseAll(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    // L'ordre suit les clés étrangères, même si les cascades suffiraient.
    await db.execAsync(`
      DELETE FROM sets;
      DELETE FROM workout_exercises;
      DELETE FROM workouts;
      DELETE FROM routine_items;
      DELETE FROM routines;
      DELETE FROM exercises;
      DELETE FROM settings;
    `);
  });
  await seedExercises(db);
}
