/**
 * Format du fichier d'export/import. Logique pure : la validation d'un
 * fichier venu de l'extérieur doit être testable sans base ni téléphone.
 */
import { MUSCLES, type Muscle } from './db/types.ts';

export const BACKUP_APP = 'gymlog';
export const BACKUP_VERSION = 1;

export type BackupExercise = { id: string; name: string; muscle: Muscle; custom: boolean };
export type BackupRoutineItem = { exerciseId: string; position: number; sets: number };
export type BackupRoutine = { id: string; name: string; items: BackupRoutineItem[] };
export type BackupSet = {
  position: number;
  weight: number | null;
  reps: number | null;
  done: boolean;
};
export type BackupWorkoutExercise = {
  exerciseId: string;
  position: number;
  note: string | null;
  sets: BackupSet[];
};
export type BackupWorkout = {
  id: string;
  name: string;
  startedAt: number;
  endedAt: number | null;
  exercises: BackupWorkoutExercise[];
};

export type Backup = {
  app: typeof BACKUP_APP;
  version: number;
  exercises: BackupExercise[];
  routines: BackupRoutine[];
  workouts: BackupWorkout[];
};

class BackupError extends Error {}

const fail = (message: string): never => {
  throw new BackupError(message);
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const str = (v: unknown, where: string): string =>
  typeof v === 'string' && v !== '' ? v : fail(`${where} : texte attendu.`);

const num = (v: unknown, where: string): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fail(`${where} : nombre attendu.`);

const numOrNull = (v: unknown, where: string): number | null =>
  v === null || v === undefined ? null : num(v, where);

const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);

const bool = (v: unknown): boolean => v === true;

function array(v: unknown, where: string): unknown[] {
  if (v === undefined || v === null) return [];
  return Array.isArray(v) ? v : fail(`${where} : liste attendue.`);
}

function record(v: unknown, where: string): Record<string, unknown> {
  return isObject(v) ? v : fail(`${where} : objet attendu.`);
}

function muscle(v: unknown, where: string): Muscle {
  const name = str(v, where);
  return (MUSCLES as readonly string[]).includes(name)
    ? (name as Muscle)
    : fail(`${where} : muscle inconnu « ${name} ».`);
}

/**
 * Relit un fichier d'export. Rejette tout ce qui ne vient pas de GymLog :
 * importer un JSON quelconque ne doit jamais abîmer la base.
 */
export function parseBackup(raw: unknown): Backup {
  const root = isObject(raw) ? raw : fail('Ce fichier n’est pas un export GymLog.');

  if (root.app !== BACKUP_APP) {
    fail('Ce fichier n’est pas un export GymLog.');
  }
  const version = num(root.version ?? 1, 'version');
  if (version > BACKUP_VERSION) {
    fail(`Fichier en version ${version}, GymLog n’en lit que ${BACKUP_VERSION}. Mets l’app à jour.`);
  }

  const exercises = array(root.exercises, 'exercises').map((e, i) => {
    const o = record(e, `exercices[${i}]`);
    return {
      id: str(o.id, `exercices[${i}].id`),
      name: str(o.name, `exercices[${i}].name`),
      muscle: muscle(o.muscle, `exercices[${i}].muscle`),
      custom: bool(o.custom),
    };
  });

  const routines = array(root.routines, 'routines').map((r, i) => {
    const o = record(r, `routines[${i}]`);
    return {
      id: str(o.id, `routines[${i}].id`),
      name: str(o.name, `routines[${i}].name`),
      items: array(o.items, `routines[${i}].items`).map((it, j) => {
        const item = record(it, `routines[${i}].items[${j}]`);
        return {
          exerciseId: str(item.exerciseId, `routines[${i}].items[${j}].exerciseId`),
          position: num(item.position, `routines[${i}].items[${j}].position`),
          sets: num(item.sets, `routines[${i}].items[${j}].sets`),
        };
      }),
    };
  });

  const workouts = array(root.workouts, 'workouts').map((w, i) => {
    const o = record(w, `séances[${i}]`);
    return {
      id: str(o.id, `séances[${i}].id`),
      name: str(o.name, `séances[${i}].name`),
      startedAt: num(o.startedAt, `séances[${i}].startedAt`),
      endedAt: numOrNull(o.endedAt, `séances[${i}].endedAt`),
      exercises: array(o.exercises, `séances[${i}].exercises`).map((e, j) => {
        const ex = record(e, `séances[${i}].exercices[${j}]`);
        return {
          exerciseId: str(ex.exerciseId, `séances[${i}].exercices[${j}].exerciseId`),
          position: num(ex.position, `séances[${i}].exercices[${j}].position`),
          note: strOrNull(ex.note),
          sets: array(ex.sets, `séances[${i}].exercices[${j}].sets`).map((s, k) => {
            const set = record(s, `séances[${i}].exercices[${j}].séries[${k}]`);
            return {
              position: num(set.position, `séances[${i}].exercices[${j}].séries[${k}].position`),
              weight: numOrNull(set.weight, `séances[${i}].exercices[${j}].séries[${k}].weight`),
              reps: numOrNull(set.reps, `séances[${i}].exercices[${j}].séries[${k}].reps`),
              done: bool(set.done),
            };
          }),
        };
      }),
    };
  });

  return { app: BACKUP_APP, version: BACKUP_VERSION, exercises, routines, workouts };
}

/** `gymlog-2026-12-07.json` */
export function backupFileName(now: number = Date.now()): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `gymlog-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}
