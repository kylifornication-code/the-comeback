import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  LIFT_CATALOG,
  LIFT_CATEGORIES,
  catalogLiftToExercise,
  templateCategoryHint,
} from '../data/lift-catalog';
import type { CatalogLift, Exercise, LiftCategory } from '../types/plan';

interface LiftCatalogPickerProps {
  title: string;
  templateName?: string;
  excludeIds?: string[];
  onSelect: (exercise: Exercise, catalogLift: CatalogLift) => void;
  onClose: () => void;
}

export function LiftCatalogPicker({
  title,
  templateName,
  excludeIds = [],
  onSelect,
  onClose,
}: LiftCatalogPickerProps) {
  const preferred = templateName ? templateCategoryHint(templateName) : null;
  const [category, setCategory] = useState<LiftCategory | 'All'>(preferred ?? 'All');
  const [query, setQuery] = useState('');
  const excluded = useMemo(() => new Set(excludeIds), [excludeIds]);

  const lifts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIFT_CATALOG.filter((lift) => {
      if (excluded.has(lift.id)) return false;
      if (category !== 'All' && lift.category !== category) return false;
      if (q && !lift.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, query, excluded]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3"
      style={{ top: 0, left: 0, right: 0, bottom: 0 }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="aj-panel flex max-h-[min(85dvh,720px)] w-full max-w-lg flex-col overflow-hidden rounded-sm"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="aj-stripe h-2 shrink-0" />
        <div className="flex shrink-0 items-start justify-between gap-3 border-b-2 border-[var(--border)] p-4">
          <div>
            <h3 className="font-display text-3xl text-[var(--accent)]">{title}</h3>
            <p className="text-sm text-[var(--text-muted)]">
              {LIFT_CATALOG.length} lifts · pick one to use today
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border-2 border-[var(--border)] px-3 py-1 text-sm font-bold uppercase"
          >
            Close
          </button>
        </div>

        <div className="shrink-0 space-y-3 border-b-2 border-[var(--border)] p-4">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lifts…"
            className="w-full rounded-sm border-2 border-[var(--border)] bg-[var(--bg)] px-3 py-2"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('All')}
              className={[
                'rounded-sm px-3 py-1 text-xs font-bold uppercase tracking-wide',
                category === 'All'
                  ? 'bg-[var(--accent)] text-white'
                  : 'border-2 border-[var(--border)]',
              ].join(' ')}
            >
              All
            </button>
            {LIFT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={[
                  'rounded-sm px-3 py-1 text-xs font-bold uppercase tracking-wide',
                  category === cat
                    ? 'bg-[var(--accent)] text-white'
                    : 'border-2 border-[var(--border)]',
                ].join(' ')}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {lifts.length === 0 ? (
            <p className="p-4 text-sm text-[var(--text-muted)]">No lifts match that search.</p>
          ) : (
            <ul className="space-y-1">
              {lifts.map((lift) => (
                <li key={lift.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(catalogLiftToExercise(lift), lift)}
                    className="flex w-full items-center justify-between gap-3 rounded-sm px-3 py-3 text-left transition hover:bg-[var(--bg-muted)]"
                  >
                    <span>
                      <span className="block font-semibold">{lift.name}</span>
                      <span className="text-xs uppercase tracking-wide text-[var(--text-muted)]">
                        {lift.category} · {lift.defaultSets}×{lift.defaultReps}
                        {lift.trackedLift ? ` · tracks ${lift.trackedLift}` : ''}
                      </span>
                    </span>
                    <span className="text-xs font-bold uppercase text-[var(--accent)]">Add</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
