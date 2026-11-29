import type { DayMod, Exercise, WorkoutTemplate } from '../types/plan';

export function emptyDayMod(): DayMod {
  return { added: [], swaps: {}, removed: [] };
}

/** Template exercises with day swaps/removals applied, then catalog additions. */
export function getEffectiveExercises(
  template: WorkoutTemplate | undefined,
  mod: DayMod | undefined,
): Exercise[] {
  if (!template) return mod?.added ?? [];

  const removed = new Set(mod?.removed ?? []);
  const swaps = mod?.swaps ?? {};

  const base = template.exercises
    .filter((exercise) => !removed.has(exercise.id))
    .map((exercise) => swaps[exercise.id] ?? exercise);

  return [...base, ...(mod?.added ?? [])];
}
