'use client';

import { CloudOff, Mail, MapPin, MessageCircle, PackageSearch, Plus, SearchX } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Badge,
  Button,
  CardSkeletonList,
  Chip,
  ChipGroup,
  Notice,
  PageHeader,
  PageShell,
  SearchBar,
  SignInLink,
  StateMessage,
} from '@/components';
import { messageOf } from '@/lib/errors';
import { plural } from '@/lib/format';
import { useSearchTracking } from '@/lib/useSearchTracking';
import { useUrlParam } from '@/lib/useUrlParam';
import { useAuthStore } from '@/store/authStore';
import { fetchLostFoundItems } from './api';
import { LOST_FOUND_KIND_LABELS, whatsappUrl, type LostFoundItem } from './data';
import { emptyReport, ReportItemDialog } from './ReportItemDialog';

export function LostFoundPage() {
  const ready = useAuthStore((s) => s.hasHydrated);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useUrlParam('q', { text: true });
  const [kind, setKind] = useUrlParam('type');
  useSearchTracking('lost_found', search);

  const [items, setItems] = useState<LostFoundItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const [sent, setSent] = useState(false);
  // Held here so closing the form doesn't lose what was typed.
  const [draft, setDraft] = useState<ReturnType<typeof emptyReport> | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await fetchLostFoundItems());
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    if (ready && signedIn) void load();
  }, [ready, signedIn, load]);

  const results = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/);
    return (items ?? []).filter((item) => {
      if (kind && item.kind !== kind) return false;
      const text = [item.itemName, item.description, item.location, item.campus]
        .join(' ')
        .toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [items, kind, search]);

  const report = () => {
    setDraft((current) => current ?? emptyReport(user));
    setSent(false);
    setReporting(true);
  };
  const clear = () => {
    setSearch('');
    setKind('');
  };

  return (
    <PageShell>
      <PageHeader
        title="Lost & Found"
        description="Lost something on campus, or found something that isn’t yours? Post it here and deal with each other directly."
        actions={
          ready && signedIn ? <Button label="Report an item" icon={Plus} onPress={report} /> : undefined
        }
      />

      {ready && !signedIn ? (
        <StateMessage
          icon={PackageSearch}
          title="Sign in to see items and contact details"
          subtitle="Posts include a student’s contact details, so they’re shown to signed-in students only."
        >
          <SignInLink className="inline-flex min-h-11 items-center rounded-control bg-accent px-5 font-semibold text-white hover:bg-accent-strong">
            Sign in with Google
          </SignInLink>
        </StateMessage>
      ) : (
        <>
          {sent && (
            <Notice tone="ok" className="mb-4">
              Thanks. An admin will check your post before it appears here.
            </Notice>
          )}
          <SearchBar value={search} onChangeText={setSearch} label="Search by item or place" />
          <div className="mt-3">
            <ChipGroup label="Type">
              <Chip label="All items" selected={!kind} onPress={() => setKind('')} />
              <Chip label="Lost" selected={kind === 'lost'} onPress={() => setKind('lost')} />
              <Chip label="Found" selected={kind === 'found'} onPress={() => setKind('found')} />
            </ChipGroup>
          </div>

          <div className="mt-6">
            {!items ? (
              error ? (
                <StateMessage
                  icon={CloudOff}
                  title="We couldn’t load the items"
                  subtitle={error}
                  onRetry={load}
                />
              ) : (
                <CardSkeletonList />
              )
            ) : items.length === 0 ? (
              <StateMessage
                icon={PackageSearch}
                title="Nothing reported right now"
                subtitle="Lost something? Post it so whoever finds it can reach you."
              />
            ) : results.length === 0 ? (
              <StateMessage
                icon={SearchX}
                title="No items match"
                retryLabel="Clear filters"
                onRetry={clear}
              />
            ) : (
              <>
                <p role="status" className="mb-3 text-sm text-muted">
                  {plural(results.length, 'item')}
                </p>
                <ul className="grid gap-3 md:grid-cols-2">
                  {results.map((item) => (
                    <li key={item.id}>
                      <ItemCard item={item} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </>
      )}

      {reporting && draft && (
        <ReportItemDialog
          value={draft}
          onChange={setDraft}
          onClose={() => setReporting(false)}
          onSent={() => {
            setReporting(false);
            setDraft(null);
            setSent(true);
          }}
        />
      )}
    </PageShell>
  );
}

const CONTACT_LINK =
  'inline-flex min-h-9 items-center gap-2 text-link hover:underline [overflow-wrap:anywhere]';

function ItemCard({ item }: { item: LostFoundItem }) {
  const chat = item.whatsapp ? whatsappUrl(item.whatsapp) : null;
  return (
    <article className="flex h-full flex-col rounded-surface border border-line bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 text-sm text-muted">
        <Badge tone={item.kind === 'lost' ? 'warn' : 'ok'}>{LOST_FOUND_KIND_LABELS[item.kind]}</Badge>
        {item.createdAt}
      </div>
      <h2 className="mt-2.5 text-lg font-bold text-foreground">{item.itemName}</h2>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
        <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden />
        {[item.location, item.campus].filter(Boolean).join(', ')}
      </p>
      <p className="mt-3 whitespace-pre-line leading-7 text-foreground [overflow-wrap:anywhere]">
        {item.description}
      </p>
      {item.photoUrl && (
        <a
          href={item.photoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${CONTACT_LINK} mt-1 text-sm`}
        >
          See photo<span className="sr-only"> of {item.itemName} (opens in a new tab)</span>
        </a>
      )}
      <div className="mt-auto pt-3">
        <div className="flex flex-wrap items-center gap-x-5 border-t border-line pt-2 text-sm">
          <span className="text-muted">Contact {item.contactName}</span>
          <a href={`mailto:${item.email}`} className={CONTACT_LINK}>
            <Mail size={15} aria-hidden />
            {item.email}
          </a>
          {item.whatsapp &&
            (chat ? (
              <a href={chat} target="_blank" rel="noopener noreferrer" className={CONTACT_LINK}>
                <MessageCircle size={15} aria-hidden />
                WhatsApp {item.whatsapp}
              </a>
            ) : (
              <span className="text-foreground">{item.whatsapp}</span>
            ))}
        </div>
      </div>
    </article>
  );
}
