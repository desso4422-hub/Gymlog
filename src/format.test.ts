import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  formatDuration,
  formatKg,
  formatSet,
  formatTimer,
  formatVolume,
} from './format.ts';

/** Intl met une espace insécable étroite comme séparateur de milliers. */
const plain = (s: string) => s.replace(/[  ]/g, ' ');

test('les décimales s’écrivent avec une virgule', () => {
  assert.equal(formatKg(26.5), '26,5');
  assert.equal(formatKg(24), '24');
});

test('le volume est arrondi au kilo et séparé par milliers', () => {
  assert.equal(plain(formatVolume(1040)), '1 040 kg');
  assert.equal(plain(formatVolume(12400.4)), '12 400 kg');
  assert.equal(plain(formatVolume(0)), '0 kg');
});

test('la durée passe en heures au-delà de 60 minutes', () => {
  assert.equal(formatDuration(42 * 60_000), '42 min');
  assert.equal(formatDuration(65 * 60_000), '1 h 05');
  assert.equal(formatDuration(0), '0 min');
  assert.equal(formatDuration(-5000), '0 min');
});

test('le chrono est toujours en mm:ss', () => {
  assert.equal(formatTimer(72), '1:12');
  assert.equal(formatTimer(5), '0:05');
  assert.equal(formatTimer(0), '0:00');
  assert.equal(formatTimer(-3), '0:00');
});

test('une série se lit « poids × reps »', () => {
  assert.equal(formatSet(24, 10), '24 × 10');
  assert.equal(formatSet(26.5, 9), '26,5 × 9');
});
