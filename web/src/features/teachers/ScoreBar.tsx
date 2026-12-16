import React from 'react';

/** One score out of five. Says "Not rated" rather than drawing an empty bar. */
export function ScoreBar({ label, value }: { label: React.ReactNode; value: number | null }) {
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_minmax(3rem,1fr)_auto] items-center gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-line" aria-hidden>
        {value !== null && (
          <span
            className="block h-full rounded-full bg-star"
            style={{ width: `${(value / 5) * 100}%` }}
          />
        )}
      </span>
      <span className="text-right font-semibold text-foreground">
        {value === null ? (
          <span className="font-normal text-muted">Not rated</span>
        ) : (
          <>
            {value.toFixed(1)}
            <span className="sr-only"> out of 5</span>
          </>
        )}
      </span>
    </div>
  );
}
