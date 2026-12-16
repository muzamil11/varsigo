'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const CHANGE = 'nedhub:url';
const TEXT_DELAY_MS = 300;

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** Mounted once in the root layout, inside Suspense. Announces query changes
 *  made by <Link>, so useUrlParam can follow them without making every page
 *  that uses it opt out of static rendering. */
export function UrlParamSync() {
  const params = useSearchParams();
  useEffect(() => {
    window.dispatchEvent(new Event(CHANGE));
  }, [params]);
  return null;
}

/** State kept in the query string, so Back, refresh and shared links keep a
 *  student's search and filters. Reads '' during server rendering. Pass
 *  `text` for typed input: the field updates at once, the URL shortly after. */
export function useUrlParam(key: string, { text = false } = {}): [string, (value: string) => void] {
  const url = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(key) ?? '',
    () => '',
  );
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const set = useCallback(
    (value: string) => {
      const write = () => {
        const next = new URL(window.location.href);
        if (value) next.searchParams.set(key, value);
        else next.searchParams.delete(key);
        window.history.replaceState(null, '', next);
        window.dispatchEvent(new Event(CHANGE));
        setDraft(null);
      };
      if (timer.current) clearTimeout(timer.current);
      if (!text) {
        write();
        return;
      }
      setDraft(value);
      timer.current = setTimeout(write, TEXT_DELAY_MS);
    },
    [key, text],
  );

  return [draft ?? url, set];
}
