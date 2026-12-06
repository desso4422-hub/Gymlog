import assert from 'node:assert/strict';
import { test } from 'node:test';

import { displayValue, parseReps, parseWeight } from './parse.ts';

test('la virgule est acceptée comme séparateur décimal', () => {
  assert.equal(parseWeight('26,5'), 26.5);
  assert.equal(parseWeight('26.5'), 26.5);
  assert.equal(parseWeight('24'), 24);
});

test('un champ vide ne vaut pas zéro', () => {
  assert.equal(parseWeight(''), null);
  assert.equal(parseWeight('   '), null);
  assert.equal(parseReps(''), null);
});

test('le poids du corps peut être saisi à 0', () => {
  assert.equal(parseWeight('0'), 0);
});

test('les saisies invalides ou négatives sont ignorées', () => {
  for (const bad of ['abc', '-5', '1,2,3', '--', 'e5']) {
    assert.equal(parseWeight(bad), null, bad);
  }
  assert.equal(parseReps('-3'), null);
  assert.equal(parseReps('abc'), null);
});

test('les reps sont des entiers', () => {
  assert.equal(parseReps('10'), 10);
  assert.equal(parseReps('10,7'), 10);
  assert.equal(parseReps('0'), 0);
});

test('l’affichage remet une virgule et laisse le champ vide sur null', () => {
  assert.equal(displayValue(26.5), '26,5');
  assert.equal(displayValue(24), '24');
  assert.equal(displayValue(null), '');
});
