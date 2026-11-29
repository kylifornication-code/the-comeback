import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface RestTimerProps {
  endsAt: number;
  label?: string;
  onDismiss: () => void;
  onAddSeconds: (seconds: number) => void;
  onRestart: (seconds: number) => void;
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function RestTimer({
  endsAt,
  label,
  onDismiss,
  onAddSeconds,
  onRestart,
}: RestTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  const remaining = endsAt - now;
  const done = remaining <= 0;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!done) return;
    try {
      navigator.vibrate?.([120, 60, 120]);
    } catch {
      /* ignore */
    }
  }, [done]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div
        className={[
          'pointer-events-auto aj-panel w-full max-w-md overflow-hidden rounded-sm shadow-[var(--shadow)]',
          done ? 'ring-2 ring-[var(--success)]' : '',
        ].join(' ')}
      >
        <div className="aj-stripe h-1.5" />
        <div className="flex items-center justify-between gap-3 p-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">
              {done ? 'Rest done' : 'Rest timer'}
              {label ? ` · ${label}` : ''}
            </p>
            <p
              className={[
                'font-display text-5xl leading-none',
                done ? 'text-[var(--success)]' : 'text-[var(--accent)]',
              ].join(' ')}
            >
              {done ? '0:00' : formatRemaining(remaining)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap justify-end gap-1">
              <button
                type="button"
                onClick={() => onAddSeconds(30)}
                className="rounded-sm border-2 border-[var(--border)] px-2 py-1 text-xs font-bold uppercase"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={() => onRestart(90)}
                className="rounded-sm border-2 border-[var(--border)] px-2 py-1 text-xs font-bold uppercase"
              >
                1:30
              </button>
              <button
                type="button"
                onClick={() => onRestart(180)}
                className="rounded-sm border-2 border-[var(--border)] px-2 py-1 text-xs font-bold uppercase"
              >
                3:00
              </button>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-sm bg-[var(--aj-navy)] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white dark:bg-[var(--stripe)] dark:text-[var(--aj-navy)]"
            >
              {done ? 'Close' : 'Skip'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function suggestRestSeconds(exercise: {
  trackedLift?: string;
  cue?: string;
}): number {
  if (exercise.trackedLift === 'clean') return 150;
  if (exercise.trackedLift) return 180;
  const cue = exercise.cue?.toLowerCase() ?? '';
  if (cue.includes('3–4 min') || cue.includes('3-4 min')) return 210;
  if (cue.includes('2–3 min') || cue.includes('2-3 min')) return 150;
  if (cue.includes('2 min')) return 120;
  return 90;
}
