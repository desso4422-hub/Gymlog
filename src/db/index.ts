import { randomUUID } from 'expo-crypto';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrations';
import { seedExercises } from './seed';

const DB_NAME = 'gymlog.db';

let instance: SQLiteDatabase | null = null;
let opening: Promise<SQLiteDatabase> | null = null;

/**
 * Ouvre la base (une seule fois par lancement), applique les migrations et
 * insère les exercices livrés. Les appels concurrents partagent la même
 * promesse, pour ne jamais migrer deux fois en parallèle.
 */
export function getDb(): Promise<SQLiteDatabase> {
  if (instance) return Promise.resolve(instance);
  if (opening) return opening;

  opening = (async () => {
    const db = await openDatabaseAsync(DB_NAME);
    await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await migrate(db);
    await seedExercises(db);
    instance = db;
    return db;
  })();

  // Un échec ne doit pas figer une promesse rejetée pour toute la session.
  opening.catch(() => {
    opening = null;
  });

  return opening;
}

/** Identifiant des lignes créées à l'exécution. */
export const newId = (): string => randomUUID();

/** Ferme la base et oublie l'instance (tests, « tout effacer »). */
export async function closeDb(): Promise<void> {
  if (instance) {
    await instance.closeAsync();
    instance = null;
  }
  opening = null;
}

export * from './types';
