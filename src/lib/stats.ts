import type { Exercise, Goal, Plan, TrackedLift, WorkoutLog } from '../types/plan';

export type DayCompletion = 'none' | 'partial' | 'done';

export interface LiftPoint {
  date: string;
  weight: number;
  reps: number;
}

/** Required (non-optional) exercises must have every set marked done for `done`. */
export function getDayCompletion(
  exercises: Exercise[],
  log: WorkoutLog | undefined,
): DayCompletion {
  if (exercises.length === 0) return 'none';

  const required = exercises.filter((exercise) => !exercise.optional);
  if (required.length === 0) return 'none';

  const doneKeys = new Set(
    (log?.entries ?? [])
      .filter((entry) => entry.done)
      .map((entry) => `${entry.exerciseId}-${entry.setIndex}`),
  );

  let requiredDone = 0;
  let requiredTotal = 0;

  for (const exercise of required) {
    for (let setIndex = 0; setIndex < exercise.sets; setIndex += 1) {
      requiredTotal += 1;
      if (doneKeys.has(`${exercise.id}-${setIndex}`)) requiredDone += 1;
    }
  }

  if (requiredDone === 0) {
    // Optional-only progress still counts as partial
    const anyDone = (log?.entries ?? []).some((entry) => entry.done);
    return anyDone ? 'partial' : 'none';
  }

  if (requiredDone === requiredTotal) return 'done';
  return 'partial';
}

export function bestWorkingWeight(
  logs: WorkoutLog[],
  plan: Plan,
  lift: TrackedLift,
): LiftPoint[] {
  const exerciseIds = new Set(
    plan.templates.flatMap((t) =>
      t.exercises.filter((e) => e.trackedLift === lift).map((e) => e.id),
    ),
  );

  const byDate = new Map<string, LiftPoint>();

  for (const log of logs) {
    for (const entry of log.entries) {
      if (!exerciseIds.has(entry.exerciseId)) continue;
      if (!entry.done || entry.weight == null || entry.reps == null) continue;
      const prev = byDate.get(log.date);
      if (!prev || entry.weight > prev.weight) {
        byDate.set(log.date, {
          date: log.date,
          weight: entry.weight,
          reps: entry.reps,
        });
      }
    }
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function goalProgress(goal: Goal, points: LiftPoint[]) {
  const latest = points.at(-1)?.weight ?? goal.startLoad;
  const span = Math.max(goal.target1RM - goal.startLoad, 1);
  const pct = Math.min(100, Math.max(0, ((latest - goal.startLoad) / span) * 100));
  return { latest, pct };
}

export function epley1RM(weight: number, reps: number): number {
  if (reps <= 1) return weight;
  return Math.round(weight * (1 + reps / 30));
}

export interface PriorSet {
  setIndex: number;
  weight: number;
  reps: number | null;
}

export interface LastPerformance {
  date: string;
  sets: PriorSet[];
}

/** Most recent completed sets for an exercise before the given date. */
export function getLastPerformance(
  logs: WorkoutLog[],
  exerciseId: string,
  beforeDate: string,
): LastPerformance | null {
  const prior = [...logs]
    .filter((log) => log.date < beforeDate)
    .sort((a, b) => b.date.localeCompare(a.date));

  for (const log of prior) {
    const sets = log.entries
      .filter(
        (entry) =>
          entry.exerciseId === exerciseId &&
          entry.done &&
          entry.weight != null,
      )
      .sort((a, b) => a.setIndex - b.setIndex)
      .map((entry) => ({
        setIndex: entry.setIndex,
        weight: entry.weight as number,
        reps: entry.reps,
      }));

    if (sets.length > 0) {
      return { date: log.date, sets };
    }
  }

  return null;
}

export function formatPriorSets(sets: PriorSet[]): string {
  return sets
    .map((set) =>
      set.reps != null ? `${set.weight}×${set.reps}` : `${set.weight} lb`,
    )
    .join(' · ');
}
