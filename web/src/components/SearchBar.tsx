'use client';

import { Search } from 'lucide-react';
import React from 'react';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Names the field for screen readers; also the placeholder by default. */
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
}

export function SearchBar({ value, onChangeText, label, placeholder, autoFocus }: SearchBarProps) {
  return (
    <div className="relative w-full">
      <Search
        size={18}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChangeText(e.target.value)}
        aria-label={label}
        placeholder={placeholder ?? label}
        autoFocus={autoFocus}
        className="h-12 w-full rounded-control border border-control bg-card pl-11 pr-3 text-base text-foreground placeholder:text-muted"
      />
    </div>
  );
}
