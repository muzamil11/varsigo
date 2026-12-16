import React from 'react';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}

/** Filter toggle. Place a set of these inside a ChipGroup. */
export function Chip({ label, selected = false, onPress }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={selected}
      className={`min-h-9 max-w-full truncate rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        selected
          ? 'border-accent bg-accent font-semibold text-white'
          : 'border-line bg-card text-foreground hover:bg-inset'
      }`}
    >
      {label}
    </button>
  );
}

export function ChipGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {children}
    </div>
  );
}
