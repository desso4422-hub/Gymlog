import assert from 'node:assert/strict';
import { test } from 'node:test';

import { linePath, linePoints } from './chart.ts';

test('aucune valeur, aucun point', () => {
  assert.deepEqual(linePoints([], 326, 130), []);
});

test('un seul point est centré horizontalement', () => {
  const [p] = linePoints([42], 326, 130);
  assert.equal(p.x, 163);
  assert.equal(p.y, 65);
});

test('valeurs identiques : ligne plate à mi-hauteur, pas de division par zéro', () => {
  const pts = linePoints([30, 30, 30], 326, 130);
  assert.deepEqual(
    pts.map((p) => p.y),
    [65, 65, 65],
  );
});

test('les extrêmes touchent les marges haute et basse', () => {
  const pts = linePoints([31, 33, 35], 326, 130);
  assert.equal(pts[0].y, 118);
  assert.equal(pts[2].y, 12);
  assert.equal(pts[1].y, 65);
});

test('espacement horizontal conforme à la maquette (8 points sur 326)', () => {
  const xs = linePoints([1, 2, 3, 4, 5, 6, 7, 8], 326, 130).map((p) => +p.x.toFixed(1));
  assert.deepEqual(xs, [12, 55.1, 98.3, 141.4, 184.6, 227.7, 270.9, 314]);
});

test('chemin SVG : rien sous deux points', () => {
  assert.equal(linePath(linePoints([5], 326, 130)), '');
  assert.equal(linePath([]), '');
});

test('chemin SVG : un M puis des L', () => {
  const d = linePath(linePoints([10, 20], 100, 100));
  assert.equal(d, 'M12.0,88.0 L88.0,12.0');
});
