'use client';

import { X } from 'lucide-react';
import React, { useEffect, useId, useRef, useState } from 'react';

import { Button } from './Button';
import { ErrorNotice } from './Notice';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  /** Blocks closing while something is being sent. */
  busy?: boolean;
}

/** Modal built on <dialog>, so the browser traps focus, handles Escape, makes
 *  the page behind inert and returns focus on close. Render it to open it. */
export function Dialog({ title, onClose, children, wide = false, busy = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current && !busy) onClose();
      }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-surface border border-line bg-card p-0 text-foreground shadow-2xl ${
        wide ? 'max-w-4xl' : 'max-w-lg'
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-card px-5 py-3">
        <h2 id={titleId} className="min-w-0 truncate text-lg font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-muted hover:bg-inset hover:text-foreground"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Asks before something that can't be undone. Stays open, with the reason, if
 *  the action fails. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger = true,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <div className="text-[0.9375rem] leading-7 text-muted">{children}</div>
      <ErrorNotice message={error} className="mt-4" />
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button label="Cancel" variant="ghost" onPress={onClose} disabled={busy} />
        <Button
          label={confirmLabel}
          variant={danger ? 'danger' : 'primary'}
          onPress={confirm}
          loading={busy}
        />
      </div>
    </Dialog>
  );
}
