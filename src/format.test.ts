import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DAY_INITIALS,
  dayIndex,
  fold,
  weekStart,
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


// Les dates sont construites en heure locale, comme dans l'app.
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

test('lundi est le premier jour de la semaine', () => {
  assert.equal(dayIndex(at(2026, 12, 7)), 0); // lundi
  assert.equal(dayIndex(at(2026, 12, 11)), 4); // vendredi
  assert.equal(dayIndex(at(2026, 12, 13)), 6); // dimanche
});

test('weekStart tombe sur le lundi à minuit', () => {
  const start = weekStart(at(2026, 12, 11));
  const d = new Date(start);
  assert.equal(dayIndex(start), 0);
  assert.equal(d.getHours(), 0);
  assert.equal(d.getMinutes(), 0);
  assert.equal(d.getDate(), 7);
});

test('un dimanche reste rattaché à la semaine qui précède', () => {
  assert.equal(weekStart(at(2026, 12, 13)), weekStart(at(2026, 12, 7)));
});

test('un lundi est son propre début de semaine', () => {
  const monday = at(2026, 12, 7, 0);
  assert.equal(weekStart(monday), monday);
});

test('les initiales vont de lundi à dimanche', () => {
  assert.deepEqual([...DAY_INITIALS], ['L', 'M', 'M', 'J', 'V', 'S', 'D']);
});

test('fold ignore la casse, les accents et les espaces autour', () => {
  assert.equal(fold('  Développé Incliné  '), 'developpe incline');
  assert.equal(fold('ÉLÉVATIONS'), fold('elevations'));
  assert.equal(fold('Curl marteau'), fold('curl marteau'));
});

test('fold ne confond pas deux exercices différents', () => {
  assert.notEqual(fold('Curl marteau'), fold('Curl barre'));
});
