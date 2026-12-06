/**
 * Vérifie que le 1RM calculé en SQL concorde avec `est1RM()` du module stats.
 * Les deux formules vivent à des endroits différents : si l'une dérive,
 * les records affichés deviendraient faux.
 */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { est1RM } from '../stats/index.ts';
import { SCHEMA_V1 } from './migrations.ts';
import { SQL_EST_1RM } from './sql.ts';

const CASES: [number, number][] = [
  [100, 1],
  [24, 10],
  [26, 9],
  [26.5, 8],
  [60, 5],
  [12.5, 15],
  [200, 3],
];

function dbWithSets(sets: [number, number][]) {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA_V1);
  db.exec(`
    INSERT INTO exercises (id, name, muscle, custom) VALUES ('e1', 'Dips', 'Triceps', 0);
    INSERT INTO workouts (id, name, started_at, ended_at) VALUES ('w1', 'Push', 1000, 2000);
    INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note)
      VALUES ('we1', 'w1', 'e1', 0, NULL);
  `);
  const insert = db.prepare(
    'INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done) VALUES (?, ?, ?, ?, ?, 1)',
  );
  sets.forEach(([w, r], i) => insert.run(`s${i}`, 'we1', i, w, r));
  return db;
}

test('le 1RM SQL donne les mêmes valeurs que est1RM()', () => {
  const db = dbWithSets(CASES);
  const rows = db
    .prepare(`SELECT s.weight, s.reps, ${SQL_EST_1RM} AS sql1rm FROM sets s ORDER BY s.position`)
    .all() as { weight: number; reps: number; sql1rm: number }[];

  assert.equal(rows.length, CASES.length);
  for (const r of rows) {
    const expected = est1RM(r.weight, r.reps);
    assert.ok(
      Math.abs(r.sql1rm - expected) < 1e-9,
      `${r.weight} × ${r.reps} : SQL ${r.sql1rm} vs TS ${expected}`,
    );
  }
  db.close();
});

test('MAX(1RM SQL) désigne la même meilleure série que le module stats', () => {
  // 30×1 est la charge la plus lourde, 26×9 le meilleur 1RM.
  const db = dbWithSets([
    [30, 1],
    [26, 9],
    [24, 10],
  ]);
  const best = db.prepare(`SELECT MAX(${SQL_EST_1RM}) AS best FROM sets s`).get() as {
    best: number;
  };
  assert.ok(Math.abs(best.best - est1RM(26, 9)) < 1e-9);
  db.close();
});

test('sans aucune série, MAX rend NULL et non 0', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA_V1);
  const row = db.prepare(`SELECT MAX(${SQL_EST_1RM}) AS best FROM sets s`).get() as {
    best: number | null;
  };
  assert.equal(row.best, null, 'null distingue « jamais fait » de « 1RM nul »');
  db.close();
});
