'use client';

import { CloudOff } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

import { CardSkeletonList, StateMessage } from '@/components';
import { messageOf } from '@/lib/errors';
import { useAuthStore } from '@/store/authStore';

export interface AdminData<T> {
  /** The signed-in admin. The layout only renders these pages with one. */
  email: string;
  data: T | null;
  error: string | null;
  reload: () => Promise<void>;
}

/** Loads a page's data once, and again on request. A failed reload keeps what
 *  is on screen. `fetcher` must be a stable function. */
export function useAdminData<T>(fetcher: (email: string) => Promise<T>): AdminData<T> {
  const email = useAuthStore((s) => s.user?.email ?? '');
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await fetcher(email));
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [fetcher, email]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void reload();
  }, [reload]);

  return { email, data, error, reload };
}

/** Runs one row's action at a time and reports failures next to the list. */
export function useRowAction(reload: () => Promise<void>) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    setError(null);
    try {
      await action();
      await reload();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusyId(null);
    }
  };

  return { busyId, error, run };
}

export function AdminLoad<T>({
  state,
  what,
  children,
}: {
  state: AdminData<T>;
  /** Completes "We couldn't load …". */
  what: string;
  children: (data: T) => React.ReactNode;
}) {
  if (state.data !== null) return <>{children(state.data)}</>;
  return state.error ? (
    <StateMessage
      icon={CloudOff}
      title={`We couldn’t load ${what}`}
      subtitle={state.error}
      onRetry={state.reload}
    />
  ) : (
    <CardSkeletonList />
  );
}

export function AdminHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      {children && <p className="mt-1 max-w-2xl leading-7 text-muted">{children}</p>}
    </div>
  );
}

export const LIST_CLASS = 'divide-y divide-line rounded-surface border border-line bg-card';
export const ROW_CLASS =
  'flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-5';
