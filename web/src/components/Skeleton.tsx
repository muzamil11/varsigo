import React from 'react';

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-line ${className ?? ''}`} />;
}

/** Loading placeholder for any list. Announced once to screen readers. */
export function CardSkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} aria-hidden className="rounded-surface border border-line bg-card p-5">
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="mt-3 h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}
