import type { SQLiteDatabase } from 'expo-sqlite';

/** Schéma initial. Exporté pour pouvoir être testé hors de React Native. */
export const SCHEMA_V1 = `
CREATE TABLE exercises (
  id      TEXT PRIMARY KEY NOT NULL,
  name    TEXT NOT NULL,
  muscle  TEXT NOT NULL,
  custom  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE routines (
  id    TEXT PRIMARY KEY NOT NULL,
  name  TEXT NOT NULL
);

CREATE TABLE routine_items (
  id           TEXT PRIMARY KEY NOT NULL,
  routine_id   TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  exercise_id  TEXT NOT NULL REFERENCES exercises(id),
  position     INTEGER NOT NULL,
  sets         INTEGER NOT NULL DEFAULT 3
);

CREATE TABLE workouts (
  id          TEXT PRIMARY KEY NOT NULL,
  name        TEXT NOT NULL,
  started_at  INTEGER NOT NULL,
  ended_at    INTEGER
);

CREATE TABLE workout_exercises (
  id           TEXT PRIMARY KEY NOT NULL,
  workout_id   TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id  TEXT NOT NULL REFERENCES exercises(id),
  position     INTEGER NOT NULL,
  note         TEXT
);

CREATE TABLE sets (
  id                   TEXT PRIMARY KEY NOT NULL,
  workout_exercise_id  TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  position             INTEGER NOT NULL,
  weight               REAL,
  reps                 INTEGER,
  done                 INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_workouts_started_at ON workouts(started_at DESC);
CREATE INDEX idx_workout_exercises_exercise ON workout_exercises(exercise_id);
CREATE INDEX idx_workout_exercises_workout ON workout_exercises(workout_id);
CREATE INDEX idx_sets_workout_exercise ON sets(workout_exercise_id);
CREATE INDEX idx_routine_items_routine ON routine_items(routine_id);
`;

/**
 * v2 — réglages de l'application, en clé/valeur pour ne plus avoir à migrer
 * le schéma à chaque nouveau réglage.
 */
export const SCHEMA_V2 = `
CREATE TABLE settings (
  key    TEXT PRIMARY KEY NOT NULL,
  value  TEXT NOT NULL
);
`;

/**
 * Migrations versionnées via `PRAGMA user_version`.
 * Une migration = un élément du tableau. Ne jamais en modifier une déjà
 * publiée : en ajouter une nouvelle à la suite.
 */
const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  // v1 — schéma initial
  async (db) => {
    await db.execAsync(SCHEMA_V1);
  },
  // v2 — table des réglages
  async (db) => {
    await db.execAsync(SCHEMA_V2);
  },
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/** Applique les migrations manquantes. Idempotent. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  if (current > SCHEMA_VERSION) {
    throw new Error(
      `Base en version ${current}, l'application n'en connaît que ${SCHEMA_VERSION}. ` +
        'Mets à jour GymLog.',
    );
  }

  for (let v = current; v < SCHEMA_VERSION; v++) {
    await db.withTransactionAsync(async () => {
      await MIGRATIONS[v](db);
    });
    // PRAGMA n'accepte pas de paramètre lié ; v+1 est un entier issu de la boucle.
    await db.execAsync(`PRAGMA user_version = ${v + 1}`);
  }
}
