import { getDb } from './index';

/** Durée de repos par défaut, en secondes. */
export const DEFAULT_REST = 90;

/** Bornes du réglage, pour que la saisie reste sensée. */
export const MIN_REST = 15;
export const MAX_REST = 600;
export const REST_STEP = 15;

const KEY_REST = 'rest_duration';

async function read(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

async function write(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?',
    key,
    value,
    value,
  );
}

/** Ramène une durée dans les bornes, et rend la valeur par défaut si elle est illisible. */
export function clampRest(seconds: number): number {
  if (!Number.isFinite(seconds)) return DEFAULT_REST;
  return Math.min(MAX_REST, Math.max(MIN_REST, Math.round(seconds)));
}

export async function getRestDuration(): Promise<number> {
  const raw = await read(KEY_REST);
  return raw === null ? DEFAULT_REST : clampRest(Number(raw));
}

export async function setRestDuration(seconds: number): Promise<number> {
  const value = clampRest(seconds);
  await write(KEY_REST, String(value));
  return value;
}
