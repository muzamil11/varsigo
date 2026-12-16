'use client';

import { ArrowBigUp } from 'lucide-react';
import React, { useState } from 'react';

import { messageOf } from '@/lib/errors';

interface VoteButtonProps {
  count: number;
  voted: boolean;
  /** What is being voted on, for screen readers. */
  subject: string;
  toggle: () => Promise<{ voted: boolean; count: number }>;
  onChange: (result: { voted: boolean; count: number }) => void;
  onError: (message: string) => void;
}

export function VoteButton({ count, voted, subject, toggle, onChange, onError }: VoteButtonProps) {
  const [busy, setBusy] = useState(false);

  const vote = async () => {
    setBusy(true);
    try {
      onChange(await toggle());
    } catch (err) {
      onError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={vote}
      disabled={busy}
      aria-pressed={voted}
      aria-label={`Mark ${subject} as helpful, ${count} so far`}
      className={`flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-control border text-sm font-semibold leading-none disabled:opacity-60 ${
        voted ? 'border-link bg-accent-soft text-link' : 'border-line text-muted hover:bg-inset'
      }`}
    >
      <ArrowBigUp size={18} className={voted ? 'fill-current' : ''} aria-hidden />
      {count}
    </button>
  );
}
