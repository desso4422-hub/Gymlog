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
