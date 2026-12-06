import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { WorkoutSet } from '../db/types.ts';
import {
  best1RM,
  bestSet,
  doneCount,
  est1RM,
  isRecord,
  maxWeight,
  placeholderFor,
  scored,
  volume,
} from './index.ts';

const set = (p: Partial<WorkoutSet>): WorkoutSet => ({
  id: `s${p.position ?? 0}`,
  workoutExerciseId: 'we1',
  position: 0,
  weight: null,
  reps: null,
  done: false,
  ...p,
});

test('Epley : à 1 rep le 1RM vaut le poids', () => {
  assert.equal(est1RM(100, 1), 100);
});

test('Epley : poids × (1 + reps/30)', () => {
  assert.equal(est1RM(100, 10), 100 * (1 + 10 / 30));
  assert.ok(Math.abs(est1RM(24, 10) - 32) < 1e-9);
  assert.ok(Math.abs(est1RM(26, 9) - 33.8) < 1e-9);
});

test('Epley : les entrées non exploitables valent 0', () => {
  for (const [w, r] of [
    [0, 10],
    [-20, 5],
    [50, 0],
    [50, -3],
    [NaN, 5],
    [50, Infinity],
  ]) {
    assert.equal(est1RM(w, r), 0, `${w} × ${r}`);
  }
});

test('plus de reps au même poids donne un meilleur 1RM', () => {
  assert.ok(est1RM(26, 9) > est1RM(26, 8));
  assert.ok(est1RM(26, 8) > est1RM(24, 8));
});

test('scored ne garde que les séries validées et complètes', () => {
  const sets = [
    set({ position: 0, weight: 24, reps: 10, done: true }),
    set({ position: 1, weight: 26, reps: 9, done: false }), // pas validée
    set({ position: 2, weight: null, reps: 8, done: true }), // poids manquant
    set({ position: 3, weight: 26, reps: null, done: true }), // reps manquantes
    set({ position: 4, weight: 0, reps: 8, done: true }), // poids nul
  ];
  assert.deepEqual(scored(sets), [{ weight: 24, reps: 10 }]);
});

test('le volume ne compte que les séries validées', () => {
  const sets = [
    set({ position: 0, weight: 24, reps: 10, done: true }), // 240
    set({ position: 1, weight: 26, reps: 9, done: true }), // 234
    set({ position: 2, weight: 26, reps: 8, done: false }), // ignorée
  ];
  assert.equal(volume(sets), 474);
  assert.equal(doneCount(sets), 2);
});

test('le volume est 0 quand rien n’est validé', () => {
  assert.equal(volume([set({ weight: 24, reps: 10, done: false })]), 0);
  assert.equal(volume([]), 0);
});

test('bestSet prend le meilleur 1RM, pas la charge la plus lourde', () => {
  const sets = [
    { weight: 30, reps: 1 }, // 1RM 30
    { weight: 26, reps: 9 }, // 1RM 33,8
  ];
  assert.deepEqual(bestSet(sets), { weight: 26, reps: 9 });
  assert.equal(maxWeight(sets), 30);
  assert.ok(Math.abs(best1RM(sets) - 33.8) < 1e-9);
});

test('bestSet rend null sans série exploitable', () => {
  assert.equal(bestSet([]), null);
  assert.equal(best1RM([]), 0);
  assert.equal(maxWeight([]), 0);
});

test('aucun record la toute première fois', () => {
  assert.equal(isRecord(100, 10, null), false);
});

test('record seulement si le 1RM dépasse strictement le précédent', () => {
  const previous = est1RM(24, 10); // 32
  assert.equal(isRecord(26, 9, previous), true); // 33,8
  assert.equal(isRecord(24, 10, previous), false); // égalité
  assert.equal(isRecord(24, 9, previous), false); // en dessous
});

test('une série vide ne peut pas être un record', () => {
  assert.equal(isRecord(0, 10, 10), false);
  assert.equal(isRecord(50, 0, 10), false);
});

test('le pré-remplissage reprend la série de même rang', () => {
  const previous = [
    { weight: 24, reps: 10 },
    { weight: 26, reps: 9 },
    { weight: 26, reps: 8 },
  ];
  assert.deepEqual(placeholderFor(previous, 1), { weight: 26, reps: 9 });
});

test('au-delà du dernier rang, le pré-remplissage reprend la dernière série', () => {
  const previous = [
    { weight: 24, reps: 10 },
    { weight: 26, reps: 9 },
  ];
  assert.deepEqual(placeholderFor(previous, 5), { weight: 26, reps: 9 });
});

test('pas de pré-remplissage sans historique', () => {
  assert.equal(placeholderFor([], 0), null);
});
