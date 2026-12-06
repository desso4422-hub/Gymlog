/**
 * Logique pure des statistiques : aucune dépendance à React Native ni à la
 * base. Les données arrivent déjà chargées, ce qui rend tout testable en Node.
 */
import type { WorkoutSet } from '@/db/types';

/** Une série dont on sait qu'elle est exploitable pour un calcul. */
export type ScoredSet = { weight: number; reps: number };

/**
 * 1RM estimé, formule d'Epley : `poids × (1 + reps / 30)`.
 * À 1 répétition la formule vaut déjà le poids ; on garde le cas explicite
 * pour que 0 ou une valeur aberrante ne produise pas de score fantaisiste.
 */
export function est1RM(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps)) return 0;
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Ne garde que les séries validées et complètes. */
export function scored(sets: WorkoutSet[]): ScoredSet[] {
  return sets
    .filter((s) => s.done && s.weight !== null && s.reps !== null)
    .map((s) => ({ weight: s.weight as number, reps: s.reps as number }))
    .filter((s) => s.weight > 0 && s.reps > 0);
}

/** Volume = somme `poids × reps` des séries validées. */
export function volume(sets: WorkoutSet[]): number {
  return scored(sets).reduce((total, s) => total + s.weight * s.reps, 0);
}

/** Nombre de séries validées. */
export function doneCount(sets: WorkoutSet[]): number {
  return sets.filter((s) => s.done).length;
}

/** La série au meilleur 1RM estimé, ou null si aucune n'est exploitable. */
export function bestSet(sets: ScoredSet[]): ScoredSet | null {
  let best: ScoredSet | null = null;
  let bestScore = -1;
  for (const s of sets) {
    const score = est1RM(s.weight, s.reps);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

/** Meilleur 1RM estimé d'un lot de séries. 0 si aucune. */
export function best1RM(sets: ScoredSet[]): number {
  const b = bestSet(sets);
  return b ? est1RM(b.weight, b.reps) : 0;
}

/** Charge la plus lourde soulevée, toutes séries confondues. 0 si aucune. */
export function maxWeight(sets: ScoredSet[]): number {
  return sets.reduce((max, s) => Math.max(max, s.weight), 0);
}

/**
 * Une série bat-elle le record ?
 * `previousBest` à null = aucun historique : on n'affiche rien la toute
 * première fois, sinon la moindre série serait un « record ».
 */
export function isRecord(
  weight: number,
  reps: number,
  previousBest: number | null,
): boolean {
  if (previousBest === null) return false;
  const score = est1RM(weight, reps);
  if (score <= 0) return false;
  return score > previousBest;
}

/**
 * Valeurs pré-remplies pour une série : celle du même rang à la séance
 * précédente, sinon la dernière série de cette séance-là.
 * null quand l'exercice n'a jamais été fait.
 */
export function placeholderFor(
  previousSession: ScoredSet[],
  position: number,
): ScoredSet | null {
  if (previousSession.length === 0) return null;
  return previousSession[position] ?? previousSession[previousSession.length - 1];
}
