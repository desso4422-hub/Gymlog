/** Muscles utilisés pour grouper et filtrer les exercices. */
export const MUSCLES = [
  'Pectoraux',
  'Dos',
  'Épaules',
  'Biceps',
  'Triceps',
  'Jambes',
  'Fessiers',
  'Abdos',
] as const;

export type Muscle = (typeof MUSCLES)[number];

export type Exercise = {
  id: string;
  name: string;
  muscle: Muscle;
  /** true si l'utilisateur l'a créé lui-même. */
  custom: boolean;
};

export type Routine = {
  id: string;
  name: string;
};

export type RoutineItem = {
  id: string;
  routineId: string;
  exerciseId: string;
  position: number;
  /** Nombre de séries prévues. */
  sets: number;
};

export type Workout = {
  id: string;
  name: string;
  /** Epoch ms. */
  startedAt: number;
  /** Epoch ms, null tant que la séance est en cours. */
  endedAt: number | null;
};

export type WorkoutExercise = {
  id: string;
  workoutId: string;
  exerciseId: string;
  position: number;
  note: string | null;
};

export type WorkoutSet = {
  id: string;
  workoutExerciseId: string;
  position: number;
  /** kg, null tant que rien n'est saisi. */
  weight: number | null;
  reps: number | null;
  done: boolean;
};
