/**
 * Le fichier d'import vient de l'extérieur : c'est une frontière de confiance.
 * On vérifie qu'un fichier étranger ou abîmé est refusé avant d'atteindre la base.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BACKUP_APP, BACKUP_VERSION, backupFileName, parseBackup } from './backup.ts';

const valid = {
  app: 'gymlog',
  version: 1,
  exercises: [{ id: 'e1', name: 'Pec deck', muscle: 'Pectoraux', custom: false }],
  routines: [{ id: 'r1', name: 'Push', items: [{ exerciseId: 'e1', position: 0, sets: 3 }] }],
  workouts: [
    {
      id: 'w1',
      name: 'Push',
      startedAt: 1000,
      endedAt: 2000,
      exercises: [
        {
          exerciseId: 'e1',
          position: 0,
          note: null,
          sets: [{ position: 0, weight: 45, reps: 10, done: true }],
        },
      ],
    },
  ],
};

test('un export valide est relu tel quel', () => {
  const b = parseBackup(valid);
  assert.equal(b.app, BACKUP_APP);
  assert.equal(b.version, BACKUP_VERSION);
  assert.equal(b.exercises[0].name, 'Pec deck');
  assert.equal(b.routines[0].items[0].sets, 3);
  assert.equal(b.workouts[0].exercises[0].sets[0].weight, 45);
});

test('un fichier d’une autre app est refusé', () => {
  assert.throws(() => parseBackup({ app: 'hevy', version: 1 }), /pas un export GymLog/);
  assert.throws(() => parseBackup({ version: 1 }), /pas un export GymLog/);
});

test('un JSON qui n’est pas un objet est refusé', () => {
  for (const raw of [null, 42, 'gymlog', [], undefined]) {
    assert.throws(() => parseBackup(raw), /pas un export GymLog/);
  }
});

test('un fichier d’une version future est refusé plutôt que mal lu', () => {
  assert.throws(() => parseBackup({ ...valid, version: 99 }), /version 99/);
});

test('les listes absentes valent liste vide', () => {
  const b = parseBackup({ app: 'gymlog', version: 1 });
  assert.deepEqual(b.exercises, []);
  assert.deepEqual(b.routines, []);
  assert.deepEqual(b.workouts, []);
});

test('un muscle inconnu est refusé : il créerait une section fantôme', () => {
  const bad = { ...valid, exercises: [{ ...valid.exercises[0], muscle: 'Avant-bras' }] };
  assert.throws(() => parseBackup(bad), /muscle inconnu/);
});

test('le message d’erreur situe la ligne fautive', () => {
  const bad = { ...valid, exercises: [{ id: 'e1', name: 42, muscle: 'Dos', custom: false }] };
  assert.throws(() => parseBackup(bad), /exercices\[0\]\.name/);
});

test('poids et reps peuvent être absents : le poids du corps existe', () => {
  const bodyweight = {
    ...valid,
    workouts: [
      {
        ...valid.workouts[0],
        exercises: [
          {
            exerciseId: 'e1',
            position: 0,
            sets: [{ position: 0, weight: null, reps: 8, done: true }],
          },
        ],
      },
    ],
  };
  const b = parseBackup(bodyweight);
  assert.equal(b.workouts[0].exercises[0].sets[0].weight, null);
  assert.equal(b.workouts[0].exercises[0].note, null);
});

test('une séance en cours garde endedAt à null', () => {
  const b = parseBackup({ ...valid, workouts: [{ ...valid.workouts[0], endedAt: null }] });
  assert.equal(b.workouts[0].endedAt, null);
});

test('le nom de fichier porte la date du jour', () => {
  assert.equal(backupFileName(new Date(2026, 11, 7, 15).getTime()), 'gymlog-2026-12-07.json');
});
