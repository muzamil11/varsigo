'use client';

import { ExternalLink } from 'lucide-react';
import React from 'react';

import { trackEvent } from '@/lib/analytics';
import type { ImportantLink } from './data';

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** External links with their destination shown, since students submit them. */
export function LinksGrid({ links, columns = false }: { links: ImportantLink[]; columns?: boolean }) {
  return (
    <ul
      className={
        columns
          ? 'grid gap-3 md:grid-cols-2'
          : 'divide-y divide-line overflow-hidden rounded-surface border border-line bg-card'
      }
    >
      {links.map((link) => (
        <li key={link.id}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('link_opened', { link_id: link.id })}
            className={`flex h-full items-center justify-between gap-3 px-4 py-3.5 -outline-offset-2 hover:bg-inset ${
              columns ? 'rounded-surface border border-line bg-card sm:px-5' : ''
            }`}
          >
            <span className="min-w-0">
              <span className="block font-semibold text-foreground">{link.title}</span>
              <span className="mt-0.5 block truncate text-sm text-muted">
                {[link.subtitle, hostOf(link.url)].filter(Boolean).join(' · ')}
              </span>
              <span className="sr-only">(opens in a new tab)</span>
            </span>
            <ExternalLink size={17} className="shrink-0 text-muted" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
