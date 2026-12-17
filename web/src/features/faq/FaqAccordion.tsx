'use client';

import { ChevronDown, SearchX } from 'lucide-react';
import React, { useEffect, useMemo } from 'react';

import { Chip, ChipGroup, PageHeader, PageShell, SearchBar, StateMessage } from '@/components';
import { trackEvent } from '@/lib/analytics';
import { useSearchTracking } from '@/lib/useSearchTracking';
import { useUrlParam } from '@/lib/useUrlParam';
import { FAQS, FAQ_CATEGORIES, type FaqItem } from './data';

const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s,)]*[^\s,).])/;

/** Web addresses written in an answer become links. */
function Answer({ text }: { text: string }) {
  return text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a
        key={index}
        href={part.startsWith('http') ? part : `https://${part}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-link underline [overflow-wrap:anywhere]"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

/** Opens the question named in the address, e.g. /faq#gen9. */
function openFromHash() {
  const target = document.getElementById(window.location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) {
    target.open = true;
    target.scrollIntoView();
  }
}

export function FaqAccordion() {
  const [search, setSearch] = useUrlParam('q', { text: true });
  const [category, setCategory] = useUrlParam('category');
  useSearchTracking('faq', search);

  const query = search.trim().toLowerCase();
  const results = useMemo(
    () =>
      FAQS.filter(
        (item) =>
          (!category || item.category === category) &&
          (!query || `${item.question} ${item.answer}`.toLowerCase().includes(query)),
      ),
    [query, category],
  );

  useEffect(() => {
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  return (
    <PageShell>
      <PageHeader
        title="Frequently asked questions"
        description="Admissions, results and academic documents at NED. Fees and dates change, so confirm them on the official NED website before you act."
      />
      <SearchBar value={search} onChangeText={setSearch} label="Search the FAQ" />
      <div className="mt-3">
        <ChipGroup label="Category">
          {FAQ_CATEGORIES.map((value) => (
            <Chip
              key={value}
              label={value === 'All' ? 'All' : value === 'Undergraduate' ? 'Undergraduate admissions' : 'Results and documents'}
              selected={value === 'All' ? !category : category === value}
              onPress={() => setCategory(value === 'All' ? '' : value)}
            />
          ))}
        </ChipGroup>
      </div>

      {results.length === 0 ? (
        <StateMessage
          icon={SearchX}
          title="No answers match"
          subtitle="Try fewer words, or ask other students in Q&A."
          retryLabel="Clear search"
          onRetry={() => {
            setSearch('');
            setCategory('');
          }}
        />
      ) : (
        <div className="mt-6 divide-y divide-line rounded-surface border border-line bg-card">
          {results.map((item) => (
            <FaqEntry key={item.id} item={item} />
          ))}
        </div>
      )}
    </PageShell>
  );
}

function FaqEntry({ item }: { item: FaqItem }) {
  return (
    <details
      id={item.id}
      className="group scroll-mt-20"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          trackEvent('faq_opened', { faq_id: item.id, category: item.category });
        }
      }}
    >
      <summary className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 font-semibold leading-6 text-foreground -outline-offset-2 hover:bg-inset sm:px-5">
        {item.question}
        <ChevronDown
          size={18}
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <p className="max-w-4xl px-4 pb-5 leading-7 text-muted sm:px-5">
        <Answer text={item.answer} />
      </p>
    </details>
  );
}
