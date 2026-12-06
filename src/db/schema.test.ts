/**
 * Vérifie le SQL du schéma et les requêtes de nettoyage hors React Native,
 * avec le SQLite intégré à Node (aucune dépendance).
 *   node --experimental-sqlite --test src/db/schema.test.ts
 */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { SCHEMA_V1 } from './migrations.ts';
import { SEED_EXERCISES } from './seed.ts';

function freshDb() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(SCHEMA_V1);
  return db;
}

test('le schéma v1 crée les 6 tables et leurs index', () => {
  const db = freshDb();
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((r) => r.name);
  assert.deepEqual(tables, [
    'exercises',
    'routine_items',
    'routines',
    'sets',
    'workout_exercises',
    'workouts',
  ]);

  const indexes = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%'")
    .all()
    .map((r) => r.name);
  assert.ok(indexes.includes('idx_workouts_started_at'));
  assert.ok(indexes.includes('idx_workout_exercises_exercise'));
  db.close();
});

test('les exercices livrés ont des id et des noms uniques', () => {
  const ids = new Set(SEED_EXERCISES.map((e) => e.id));
  const names = new Set(SEED_EXERCISES.map((e) => e.name));
  assert.equal(ids.size, SEED_EXERCISES.length, 'id en double dans le seed');
  assert.equal(names.size, SEED_EXERCISES.length, 'nom en double dans le seed');
  assert.ok(SEED_EXERCISES.length >= 35, 'au moins 35 exercices attendus');
});

test('le seed est idempotent', () => {
  const db = freshDb();
  const insert = db.prepare(
    'INSERT OR IGNORE INTO exercises (id, name, muscle, custom) VALUES (?, ?, ?, 0)',
  );
  for (const pass of [1, 2]) {
    for (const e of SEED_EXERCISES) insert.run(e.id, e.name, e.muscle);
    const n = db.prepare('SELECT COUNT(*) AS n FROM exercises').get().n;
    assert.equal(n, SEED_EXERCISES.length, `passe ${pass}`);
  }
  db.close();
});

test('supprimer une séance supprime ses exercices et ses séries', () => {
  const db = freshDb();
  db.exec(`
    INSERT INTO exercises (id, name, muscle, custom) VALUES ('e1', 'Dips', 'Triceps', 0);
    INSERT INTO workouts (id, name, started_at, ended_at) VALUES ('w1', 'Push', 1000, NULL);
    INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note)
      VALUES ('we1', 'w1', 'e1', 0, NULL);
    INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done)
      VALUES ('s1', 'we1', 0, 40, 10, 1);
  `);
  db.prepare('DELETE FROM workouts WHERE id = ?').run('w1');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM workout_exercises').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sets').get().n, 0);
  db.close();
});

test('terminer une séance jette les séries non validées et les exercices vides', () => {
  const db = freshDb();
  db.exec(`
    INSERT INTO exercises (id, name, muscle, custom) VALUES
      ('e1', 'Dips', 'Triceps', 0), ('e2', 'Gainage', 'Abdos', 0);
    INSERT INTO workouts (id, name, started_at, ended_at) VALUES ('w1', 'Push', 1000, NULL);
    INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note) VALUES
      ('we1', 'w1', 'e1', 0, NULL),
      ('we2', 'w1', 'e2', 1, NULL);
    INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done) VALUES
      ('s1', 'we1', 0, 40, 10, 1),
      ('s2', 'we1', 1, NULL, NULL, 0),
      ('s3', 'we2', 0, NULL, NULL, 0);
  `);

  db.prepare(
    `DELETE FROM sets WHERE done = 0 AND workout_exercise_id IN
       (SELECT id FROM workout_exercises WHERE workout_id = ?)`,
  ).run('w1');
  db.prepare(
    `DELETE FROM workout_exercises
     WHERE workout_id = ?
       AND id NOT IN (SELECT DISTINCT workout_exercise_id FROM sets)`,
  ).run('w1');

  const remainingSets = db.prepare('SELECT id FROM sets ORDER BY id').all().map((r) => r.id);
  const remainingEx = db
    .prepare('SELECT id FROM workout_exercises ORDER BY id')
    .all()
    .map((r) => r.id);
  assert.deepEqual(remainingSets, ['s1'], 'seule la série validée reste');
  assert.deepEqual(remainingEx, ['we1'], "l'exercice sans série validée est retiré");
  db.close();
});
