import { format, parseISO } from 'date-fns';
import { useMemo, useState } from 'react';
import { useComebackStore } from '../app/store';
import { getEffectiveExercises } from '../lib/day-exercises';
import { getTemplateForDate, getWeekForDate } from '../lib/schedule';
import { formatPriorSets, getLastPerformance, type PriorSet } from '../lib/stats';
import type { Exercise, LoadValue, TrackedLift } from '../types/plan';
import { LiftCatalogPicker } from './LiftCatalogPicker';
import { RestTimer, suggestRestSeconds } from './RestTimer';

function plannedLoad(
  lift: TrackedLift | undefined,
  loads: Record<TrackedLift, LoadValue> | undefined,
  cleanLoad: LoadValue | undefined,
  exerciseId: string,
): string | null {
  if (!lift || !loads) return null;
  const value = loads[lift];
  if (value === 'deload') return 'Deload · ~80–85% prior / half sets';
  if (value === 'assess') return 'Assess / test week';
  if (exerciseId === 'clean-tech' && typeof cleanLoad === 'number') {
    const tech = Math.floor((cleanLoad * 0.65) / 5) * 5;
    return `${tech} lb tech`;
  }
  if (typeof value === 'number') return `${value} lb`;
  return null;
}

function parseRepHint(reps: string): number | null {
  const match = reps.match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

type PickerMode =
  | { type: 'add' }
  | { type: 'swap'; originalId: string }
  | null;

export function DayWorkout({ date }: { date: string }) {
  const plan = useComebackStore((s) => s.plan);
  const logs = useComebackStore((s) => s.logs);
  const dayMods = useComebackStore((s) => s.dayMods);
  const upsertSet = useComebackStore((s) => s.upsertSet);
  const moveSession = useComebackStore((s) => s.moveSession);
  const addExerciseToDay = useComebackStore((s) => s.addExerciseToDay);
  const swapExerciseOnDay = useComebackStore((s) => s.swapExerciseOnDay);
  const removeExerciseFromDay = useComebackStore((s) => s.removeExerciseFromDay);
  const setView = useComebackStore((s) => s.setView);

  const template = getTemplateForDate(plan, date);
  const week = getWeekForDate(plan, date);
  const log = logs.find((l) => l.date === date);
  const mod = dayMods[date];
  const [moveTo, setMoveTo] = useState('');
  const [picker, setPicker] = useState<PickerMode>(null);
  const [rest, setRest] = useState<{ endsAt: number; label: string } | null>(null);

  function startRest(seconds: number, label: string) {
    setRest({ endsAt: Date.now() + seconds * 1000, label });
  }

  const exercises = useMemo(
    () => getEffectiveExercises(template, mod),
    [template, mod],
  );

  const addedIds = useMemo(
    () => new Set(mod?.added.map((exercise) => exercise.id) ?? []),
    [mod],
  );

  const originalIdByCurrent = useMemo(() => {
    const map = new Map<string, string>();
    for (const [originalId, replacement] of Object.entries(mod?.swaps ?? {})) {
      map.set(replacement.id, originalId);
    }
    return map;
  }, [mod]);

  const entryMap = useMemo(() => {
    const map = new Map<string, { weight: number | null; reps: number | null; done: boolean }>();
    for (const e of log?.entries ?? []) {
      map.set(`${e.exerciseId}-${e.setIndex}`, e);
    }
    return map;
  }, [log]);

  const lastByExercise = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getLastPerformance>>();
    for (const exercise of exercises) {
      map.set(exercise.id, getLastPerformance(logs, exercise.id, date));
    }
    return map;
  }, [logs, exercises, date]);

  function updateSet(
    exercise: Exercise,
    setIndex: number,
    patch: Partial<{ weight: number | null; reps: number | null; done: boolean }>,
  ) {
    if (!template) return;
    const key = `${exercise.id}-${setIndex}`;
    const current = entryMap.get(key) ?? {
      weight: null as number | null,
      reps: parseRepHint(exercise.reps),
      done: false,
    };

    let weight = patch.weight !== undefined ? patch.weight : current.weight;
    if (weight == null && exercise.trackedLift && week) {
      const planned = week.loads[exercise.trackedLift];
      if (typeof planned === 'number') {
        weight =
          exercise.id === 'clean-tech'
            ? Math.floor((planned * 0.65) / 5) * 5
            : planned;
      }
    }

    upsertSet(date, template.id, {
      exerciseId: exercise.id,
      setIndex,
      weight,
      reps: patch.reps !== undefined ? patch.reps : current.reps,
      done: patch.done !== undefined ? patch.done : current.done,
    });
  }

  function bumpWeight(exercise: Exercise, setIndex: number, delta: number) {
    const key = `${exercise.id}-${setIndex}`;
    const current = entryMap.get(key);
    const base =
      current?.weight ??
      (exercise.trackedLift && typeof week?.loads[exercise.trackedLift] === 'number'
        ? (week.loads[exercise.trackedLift] as number)
        : 0);
    updateSet(exercise, setIndex, { weight: Math.max(0, base + delta) });
  }

  function copyPrev(exercise: Exercise, setIndex: number) {
    if (setIndex === 0) return;
    const prev = entryMap.get(`${exercise.id}-${setIndex - 1}`);
    if (!prev) return;
    updateSet(exercise, setIndex, {
      weight: prev.weight,
      reps: prev.reps,
    });
  }

  function resolvePrior(
    setIndex: number,
    lastBySet: Map<number, PriorSet>,
    lastSets: PriorSet[] | undefined,
  ): PriorSet | null {
    return lastBySet.get(setIndex) ?? lastSets?.at(-1) ?? null;
  }

  function applyPrior(
    exercise: Exercise,
    setIndex: number,
    prior: PriorSet,
    weightDelta = 0,
  ) {
    updateSet(exercise, setIndex, {
      weight: Math.max(0, prior.weight + weightDelta),
      reps: prior.reps ?? parseRepHint(exercise.reps),
    });
  }

  function applyPriorAll(exercise: Exercise, lastSets: PriorSet[], weightDelta = 0) {
    for (let i = 0; i < exercise.sets; i += 1) {
      const prior = lastSets.find((set) => set.setIndex === i) ?? lastSets.at(-1);
      if (!prior) continue;
      applyPrior(exercise, i, prior, weightDelta);
    }
  }

  function toggleDone(exercise: Exercise, setIndex: number) {
    const key = `${exercise.id}-${setIndex}`;
    const entry = entryMap.get(key);
    const markingDone = !entry?.done;
    updateSet(exercise, setIndex, {
      done: markingDone,
      weight: entry?.weight ?? null,
      reps: entry?.reps ?? parseRepHint(exercise.reps),
    });
    if (markingDone) {
      startRest(suggestRestSeconds(exercise), `Set ${setIndex + 1}`);
    }
  }

  function handleMove() {
    if (!moveTo || !template) return;
    moveSession(date, moveTo);
    setView({ name: 'day', date: moveTo });
  }

  function handleRemove(exercise: Exercise) {
    const isAdded = addedIds.has(exercise.id);
    const originalId = originalIdByCurrent.get(exercise.id) ?? exercise.id;
    removeExerciseFromDay(date, isAdded ? exercise.id : originalId, isAdded);
  }

  if (!template) {
    return (
      <div className="animate-fade-up space-y-4">
        <button
          type="button"
          onClick={() => setView({ name: 'calendar' })}
          className="text-sm font-semibold uppercase tracking-wide text-[var(--accent)]"
        >
          ← Calendar
        </button>
        <div className="aj-panel rounded-sm p-6">
          <h2 className="font-display text-4xl">{format(parseISO(date), 'EEEE, MMM d')}</h2>
          <p className="mt-2 text-[var(--text-muted)]">Rest day — no session scheduled.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={['animate-fade-up space-y-4', rest ? 'pb-28' : ''].join(' ')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setView({ name: 'calendar' })}
          className="text-sm font-semibold uppercase tracking-wide text-[var(--accent)]"
        >
          ← Calendar
        </button>
        {week && (
          <span className="rounded-sm bg-[var(--accent)] px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
            Week {week.week} · {week.phase}
          </span>
        )}
      </div>

      <div className="aj-panel overflow-hidden rounded-sm">
        <div className="aj-stripe h-2" />
        <div className="flex flex-wrap items-end justify-between gap-3 p-5">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">
              Average Joe&apos;s Floor · {format(parseISO(date), 'EEEE, MMM d')}
            </p>
            <h2 className="font-display text-5xl text-[var(--accent)]">{template.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => setPicker({ type: 'add' })}
            className="rounded-sm bg-[var(--accent)] px-4 py-2 font-bold uppercase tracking-wide text-white"
          >
            Add lift
          </button>
        </div>
      </div>

      <div className="aj-panel space-y-3 rounded-sm p-4">
        <h3 className="font-display text-2xl">Move workout</h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-[var(--text-muted)]">New date</span>
            <input
              type="date"
              value={moveTo}
              min={plan.startDate}
              max={plan.endDate}
              onChange={(e) => setMoveTo(e.target.value)}
              className="rounded-sm border-2 border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </label>
          <button
            type="button"
            disabled={!moveTo}
            onClick={handleMove}
            className="rounded-sm bg-[var(--aj-navy)] px-4 py-2 font-bold uppercase tracking-wide text-white disabled:opacity-40 dark:bg-[var(--stripe)] dark:text-[var(--aj-navy)]"
          >
            Move / swap
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {exercises.map((exercise) => {
          const hint = plannedLoad(
            exercise.trackedLift,
            week?.loads,
            week?.loads.clean,
            exercise.id,
          );
          const last = lastByExercise.get(exercise.id) ?? null;
          const lastBySet = new Map(last?.sets.map((set) => [set.setIndex, set]) ?? []);
          const isAdded = addedIds.has(exercise.id);
          const isSwapped = originalIdByCurrent.has(exercise.id);
          const swapOriginalId = originalIdByCurrent.get(exercise.id) ?? exercise.id;

          return (
            <section key={`${swapOriginalId}-${exercise.id}`} className="aj-panel rounded-sm p-4">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-3xl leading-none">{exercise.name}</h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {exercise.sets} × {exercise.reps}
                    {exercise.optional ? ' · optional' : ''}
                    {isAdded ? ' · added today' : ''}
                    {isSwapped ? ' · swapped today' : ''}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">{exercise.cue}</p>
                  {last && (
                    <div className="mt-2 space-y-2">
                      <p className="text-sm font-semibold text-[var(--aj-navy)] dark:text-[var(--stripe)]">
                        Last · {format(parseISO(last.date), 'MMM d')}:{' '}
                        {formatPriorSets(last.sets)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => applyPriorAll(exercise, last.sets)}
                          className="rounded-sm border-2 border-[var(--border)] bg-[var(--bg-muted)] px-2 py-1 text-xs font-bold uppercase"
                        >
                          Use last
                        </button>
                        <button
                          type="button"
                          onClick={() => applyPriorAll(exercise, last.sets, 5)}
                          className="rounded-sm border-2 border-[var(--accent)] px-2 py-1 text-xs font-bold uppercase text-[var(--accent)]"
                        >
                          +5 from last
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  {hint && (
                    <div className="rounded-sm border-2 border-[var(--accent)] px-2 py-1 text-sm font-bold text-[var(--accent)]">
                      Target {hint}
                    </div>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPicker({
                          type: 'swap',
                          originalId: isAdded ? exercise.id : swapOriginalId,
                        })
                      }
                      className="rounded-sm border-2 border-[var(--border)] px-2 py-1 text-xs font-bold uppercase"
                    >
                      Swap
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(exercise)}
                      className="rounded-sm border-2 border-[var(--accent)] px-2 py-1 text-xs font-bold uppercase text-[var(--accent)]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {Array.from({ length: exercise.sets }, (_, i) => {
                  const key = `${exercise.id}-${i}`;
                  const entry = entryMap.get(key);
                  const prior = lastBySet.get(i);
                  return (
                    <div
                      key={key}
                      className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2 rounded-sm bg-[var(--bg-muted)] p-2 sm:grid-cols-[3rem_1fr_1fr_auto_auto]"
                    >
                      <span className="font-display text-2xl text-[var(--accent)]">
                        {i + 1}
                      </span>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="h-10 w-10 rounded-sm border-2 border-[var(--border)] bg-[var(--bg-elevated)] text-lg font-bold"
                            onClick={() => bumpWeight(exercise, i, -5)}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            inputMode="decimal"
                            placeholder="lb"
                            value={entry?.weight ?? ''}
                            onChange={(e) =>
                              updateSet(exercise, i, {
                                weight: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                            className="w-full min-w-0 rounded-sm border-2 border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-2 text-center text-lg font-bold"
                          />
                          <button
                            type="button"
                            className="h-10 w-10 rounded-sm border-2 border-[var(--border)] bg-[var(--bg-elevated)] text-lg font-bold"
                            onClick={() => bumpWeight(exercise, i, 5)}
                          >
                            +
                          </button>
                        </div>
                        {(() => {
                          const priorForSet = resolvePrior(i, lastBySet, last?.sets);
                          if (!priorForSet && !prior) return null;
                          const source = priorForSet ?? prior!;
                          return (
                            <div className="flex flex-wrap items-center gap-1 pl-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                                Last{' '}
                                {source.reps != null
                                  ? `${source.weight}×${source.reps}`
                                  : `${source.weight} lb`}
                              </span>
                              <button
                                type="button"
                                onClick={() => applyPrior(exercise, i, source)}
                                className="rounded-sm border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-bold uppercase"
                              >
                                Use
                              </button>
                              <button
                                type="button"
                                onClick={() => applyPrior(exercise, i, source, 5)}
                                className="rounded-sm border border-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--accent)]"
                              >
                                +5
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                      <input
                        type="number"
                        inputMode="numeric"
                        placeholder="reps"
                        value={entry?.reps ?? ''}
                        onChange={(e) =>
                          updateSet(exercise, i, {
                            reps: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-full self-start rounded-sm border-2 border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-2 text-center text-lg font-bold"
                      />
                      {i > 0 && (
                        <button
                          type="button"
                          className="hidden self-start rounded-sm border-2 border-[var(--border)] px-2 py-2 text-xs font-bold uppercase sm:block"
                          onClick={() => copyPrev(exercise, i)}
                        >
                          Copy
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleDone(exercise, i)}
                        className={[
                          'self-start rounded-sm px-3 py-2 text-xs font-bold uppercase tracking-wide',
                          entry?.done
                            ? 'bg-[var(--success)] text-white'
                            : 'border-2 border-[var(--border)] bg-[var(--bg-elevated)]',
                        ].join(' ')}
                      >
                        {entry?.done ? 'Done' : 'Mark'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {rest && (
        <RestTimer
          endsAt={rest.endsAt}
          label={rest.label}
          onDismiss={() => setRest(null)}
          onAddSeconds={(seconds) =>
            setRest((current) =>
              current
                ? { ...current, endsAt: Math.max(Date.now(), current.endsAt) + seconds * 1000 }
                : current,
            )
          }
          onRestart={(seconds) => startRest(seconds, rest.label)}
        />
      )}

      {picker && (
        <LiftCatalogPicker
          title={picker.type === 'add' ? 'Add lift' : 'Swap lift'}
          templateName={template.name}
          excludeIds={exercises.map((exercise) => exercise.id)}
          onClose={() => setPicker(null)}
          onSelect={(exercise) => {
            if (picker.type === 'add') addExerciseToDay(date, exercise);
            else swapExerciseOnDay(date, picker.originalId, exercise);
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
