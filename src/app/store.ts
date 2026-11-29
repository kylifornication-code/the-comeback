import { openDB, type IDBPDatabase } from 'idb';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createSeedPlan } from '../data/seed-plan';
import { emptyDayMod } from '../lib/day-exercises';
import { moveWorkout, withGeneratedSchedule } from '../lib/schedule';
import type { AppView, DayMod, DayMods, Exercise, Plan, SetEntry, WorkoutLog } from '../types/plan';

type ThemeMode = 'light' | 'dark';

interface ComebackState {
  hydrated: boolean;
  theme: ThemeMode;
  view: AppView;
  plan: Plan;
  logs: WorkoutLog[];
  dayMods: DayMods;
  setHydrated: (value: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setView: (view: AppView) => void;
  setPlan: (plan: Plan) => void;
  updatePlan: (updater: (plan: Plan) => Plan) => void;
  moveSession: (fromDate: string, toDate: string) => void;
  addExerciseToDay: (date: string, exercise: Exercise) => void;
  swapExerciseOnDay: (date: string, originalId: string, replacement: Exercise) => void;
  removeExerciseFromDay: (date: string, exerciseId: string, isAdded: boolean) => void;
  upsertSet: (
    date: string,
    templateId: string,
    entry: SetEntry,
  ) => void;
  getLog: (date: string) => WorkoutLog | undefined;
  exportData: () => string;
  importData: (json: string) => void;
  resetToSeed: () => void;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB('the-comeback', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
      },
    });
  }
  return dbPromise;
}

const idbStorage: StateStorage = {
  getItem: async (name) => {
    const db = getDb();
    if (!db) return null;
    return (await (await db).get('kv', name)) ?? null;
  },
  setItem: async (name, value) => {
    const db = getDb();
    if (!db) return;
    await (await db).put('kv', value, name);
  },
  removeItem: async (name) => {
    const db = getDb();
    if (!db) return;
    await (await db).delete('kv', name);
  },
};

function applyTheme(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    localStorage.setItem('the-comeback-theme', theme);
  } catch {
    /* ignore */
  }
}

function ensureMod(dayMods: DayMods, date: string): DayMod {
  return dayMods[date] ? structuredClone(dayMods[date]) : emptyDayMod();
}

function pruneMod(mod: DayMod): DayMod | null {
  if (mod.added.length === 0 && mod.removed.length === 0 && Object.keys(mod.swaps).length === 0) {
    return null;
  }
  return mod;
}

function writeMod(dayMods: DayMods, date: string, mod: DayMod): DayMods {
  const next = { ...dayMods };
  const pruned = pruneMod(mod);
  if (!pruned) delete next[date];
  else next[date] = pruned;
  return next;
}

export const useComebackStore = create<ComebackState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      theme: 'light',
      view: { name: 'calendar' },
      plan: createSeedPlan(),
      logs: [],
      dayMods: {},
      setHydrated: (value) => set({ hydrated: value }),
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      setView: (view) => set({ view }),
      setPlan: (plan) => set({ plan: withGeneratedSchedule(plan) }),
      updatePlan: (updater) =>
        set((state) => ({ plan: withGeneratedSchedule(updater(state.plan)) })),
      moveSession: (fromDate, toDate) =>
        set((state) => {
          const dayMods = { ...state.dayMods };
          const movingMod = dayMods[fromDate];
          if (movingMod) {
            delete dayMods[fromDate];
            const target = dayMods[toDate];
            dayMods[toDate] = target
              ? {
                  added: [...target.added, ...movingMod.added],
                  swaps: { ...target.swaps, ...movingMod.swaps },
                  removed: [...new Set([...target.removed, ...movingMod.removed])],
                }
              : movingMod;
          }

          return {
            plan: {
              ...state.plan,
              schedule: moveWorkout(state.plan.schedule, fromDate, toDate),
            },
            dayMods,
          };
        }),
      addExerciseToDay: (date, exercise) =>
        set((state) => {
          const mod = ensureMod(state.dayMods, date);
          if (
            mod.added.some((item) => item.id === exercise.id) ||
            Object.values(mod.swaps).some((item) => item.id === exercise.id)
          ) {
            return state;
          }
          mod.added.push(exercise);
          return { dayMods: writeMod(state.dayMods, date, mod) };
        }),
      swapExerciseOnDay: (date, originalId, replacement) =>
        set((state) => {
          const mod = ensureMod(state.dayMods, date);
          const addedIdx = mod.added.findIndex((item) => item.id === originalId);
          if (addedIdx >= 0) {
            mod.added[addedIdx] = replacement;
          } else {
            mod.swaps[originalId] = replacement;
            mod.removed = mod.removed.filter((id) => id !== originalId);
          }
          return { dayMods: writeMod(state.dayMods, date, mod) };
        }),
      removeExerciseFromDay: (date, exerciseId, isAdded) =>
        set((state) => {
          const mod = ensureMod(state.dayMods, date);
          if (isAdded) {
            mod.added = mod.added.filter((item) => item.id !== exerciseId);
          } else {
            // exerciseId is the template original id — drop any swap and hide for today
            delete mod.swaps[exerciseId];
            if (!mod.removed.includes(exerciseId)) {
              mod.removed.push(exerciseId);
            }
          }
          return { dayMods: writeMod(state.dayMods, date, mod) };
        }),
      upsertSet: (date, templateId, entry) =>
        set((state) => {
          const existing = state.logs.find((l) => l.date === date);
          if (!existing) {
            const log: WorkoutLog = {
              id: `log-${date}`,
              date,
              templateId,
              entries: [entry],
            };
            return { logs: [...state.logs, log] };
          }

          const entries = [...existing.entries];
          const idx = entries.findIndex(
            (e) => e.exerciseId === entry.exerciseId && e.setIndex === entry.setIndex,
          );
          if (idx >= 0) entries[idx] = entry;
          else entries.push(entry);

          return {
            logs: state.logs.map((l) =>
              l.date === date ? { ...l, templateId, entries } : l,
            ),
          };
        }),
      getLog: (date) => get().logs.find((l) => l.date === date),
      exportData: () =>
        JSON.stringify(
          {
            version: 2,
            exportedAt: new Date().toISOString(),
            plan: get().plan,
            logs: get().logs,
            dayMods: get().dayMods,
            theme: get().theme,
          },
          null,
          2,
        ),
      importData: (json) => {
        const data = JSON.parse(json) as {
          plan?: Plan;
          logs?: WorkoutLog[];
          dayMods?: DayMods;
          theme?: ThemeMode;
        };
        if (!data.plan) throw new Error('Missing plan in import');
        set({
          plan: withGeneratedSchedule(data.plan),
          logs: data.logs ?? [],
          dayMods: data.dayMods ?? {},
          theme: data.theme ?? get().theme,
        });
        if (data.theme) applyTheme(data.theme);
      },
      resetToSeed: () =>
        set({
          plan: createSeedPlan(),
          logs: [],
          dayMods: {},
          view: { name: 'calendar' },
        }),
    }),
    {
      name: 'the-comeback-store',
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({
        theme: state.theme,
        plan: state.plan,
        logs: state.logs,
        dayMods: state.dayMods,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyTheme(state.theme);
          state.setHydrated(true);
        }
      },
    },
  ),
);
