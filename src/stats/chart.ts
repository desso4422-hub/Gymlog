/**
 * Mise à l'échelle d'une courbe, en logique pure pour rester testable.
 * Reprend les proportions de la maquette : marge de 12 px, points
 * régulièrement espacés, valeur la plus haute en haut.
 */

export type Point = { x: number; y: number };

export function linePoints(values: number[], width: number, height: number, pad = 12): Point[] {
  if (values.length === 0) return [];

  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const last = values.length - 1;

  return values.map((v, i) => ({
    // Un point seul se place au centre plutôt qu'au bord.
    x: last === 0 ? width / 2 : pad + (innerW * i) / last,
    // Toutes les valeurs égales : ligne plate à mi-hauteur, pas de division par zéro.
    y: span === 0 ? height / 2 : pad + innerH * (1 - (v - min) / span),
  }));
}

/** Chemin SVG passant par les points. Vide s'il y en a moins de deux. */
export function linePath(points: Point[]): string {
  if (points.length < 2) return '';
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
}
