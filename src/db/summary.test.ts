/**
 * Vérifie la requête de résumé de séance : regroupement par exercice,
 * exclusion des séries non validées, et le cas du poids du corps où la
 * charge est NULL.
 */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { SCHEMA_V1 } from './migrations.ts';
import { sqlWorkoutSummary } from './sql.ts';

type Row = { workout_id: string; name: string; n: number; top: number | null; vol: number | null };

function db() {
  const d = new DatabaseSync(':memory:');
  d.exec(SCHEMA_V1);
  d.exec(`
    INSERT INTO exercises (id, name, muscle, custom) VALUES
      ('e1', 'Pec deck', 'Pectoraux', 0),
      ('e2', 'Tractions', 'Dos', 0);
    INSERT INTO workouts (id, name, started_at, ended_at) VALUES
      ('w1', 'Push', 1000, 5000),
      ('w2', 'Pull', 9000, 12000);
    INSERT INTO workout_exercises (id, workout_id, exercise_id, position, note) VALUES
      ('we1', 'w1', 'e1', 0, NULL),
      ('we2', 'w1', 'e2', 1, NULL),
      ('we3', 'w2', 'e2', 0, NULL);
    INSERT INTO sets (id, workout_exercise_id, position, weight, reps, done) VALUES
      ('s1', 'we1', 0, 45, 10, 1),
      ('s2', 'we1', 1, 50, 8, 1),
      ('s3', 'we1', 2, 50, NULL, 0),
      ('s4', 'we2', 0, NULL, 8, 1),
      ('s5', 'we2', 1, NULL, 6, 1),
      ('s6', 'we3', 0, 10, 5, 1);
  `);
  return d;
}

const rows = (d: DatabaseSync, ids: string[]) =>
  d.prepare(sqlWorkoutSummary(ids.length)).all(...ids) as unknown as Row[];

test('une ligne par exercice, dans l’ordre de la séance', () => {
  const d = db();
  const r = rows(d, ['w1', 'w2']);
  assert.deepEqual(
    r.map((x) => [x.workout_id, x.name]),
    [
      ['w1', 'Pec deck'],
      ['w1', 'Tractions'],
      ['w2', 'Tractions'],
    ],
  );
  d.close();
});

test('les séries non validées ne comptent pas', () => {
  const d = db();
  const pec = rows(d, ['w1'])[0];
  assert.equal(pec.n, 2, 's3 n’est pas validée');
  assert.equal(pec.top, 50);
  assert.equal(pec.vol, 45 * 10 + 50 * 8);
  d.close();
});

test('poids du corps : charge NULL, volume NULL, séries comptées', () => {
  const d = db();
  const tractions = rows(d, ['w1'])[1];
  assert.equal(tractions.n, 2);
  assert.equal(tractions.top, null, 'NULL distingue le poids du corps d’une charge de 0');
  assert.equal(tractions.vol, null);
  d.close();
});

test('aucune séance demandée, aucune ligne', () => {
  const d = db();
  assert.deepEqual(rows(d, ['inconnu']), []);
  d.close();
});
