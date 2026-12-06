/**
 * Fragments SQL partagés. Fichier sans import, pour rester utilisable
 * dans les tests Node comme dans l'app.
 */

/**
 * 1RM estimé (Epley) calculé en SQL, pour ne pas remonter tout l'historique
 * en mémoire. Doit rester équivalent à `est1RM()` du module stats :
 * `src/db/history.test.ts` vérifie que les deux concordent.
 * `s` est l'alias attendu pour la table `sets`.
 */
export const SQL_EST_1RM = `CASE
  WHEN s.reps = 1 THEN s.weight
  ELSE s.weight * (1 + s.reps / 30.0)
END`;

/**
 * Résumé par exercice de plusieurs séances d'un coup : nombre de séries
 * validées, charge la plus lourde (NULL si tout était au poids du corps) et
 * volume. `count` est le nombre d'identifiants de séance passés en paramètre.
 * Requête ici plutôt que dans le repository pour être testable en Node.
 */
export const sqlWorkoutSummary = (count: number): string => `
  SELECT we.workout_id, e.name, COUNT(s.id) AS n,
         MAX(s.weight) AS top, SUM(s.weight * s.reps) AS vol
  FROM sets s
  JOIN workout_exercises we ON we.id = s.workout_exercise_id
  JOIN exercises e ON e.id = we.exercise_id
  WHERE s.done = 1 AND s.reps > 0
    AND we.workout_id IN (${Array(count).fill('?').join(',')})
  GROUP BY we.id
  ORDER BY we.workout_id, we.position`;
