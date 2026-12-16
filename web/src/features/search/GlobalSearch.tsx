'use client';

import { SearchX } from 'lucide-react';
import Link from 'next/link';
import React, { useCallback, useEffect, useState } from 'react';

import {
  ErrorNotice,
  PageHeader,
  PageShell,
  SearchBar,
  SignInLink,
  StateMessage,
} from '@/components';
import { FAQS } from '@/features/faq/data';
import { fetchPapers } from '@/features/papers/api';
import type { Paper } from '@/features/papers/data';
import { fetchQuestions } from '@/features/questions/api';
import type { QuestionListItem } from '@/features/questions/data';
import { fetchTeachers } from '@/features/teachers/api';
import type { TeacherListItem } from '@/features/teachers/data';
import { plural } from '@/lib/format';
import { useSearchTracking } from '@/lib/useSearchTracking';
import { useUrlParam } from '@/lib/useUrlParam';
import { useAuthStore } from '@/store/authStore';
import {
  SEARCH_CATEGORY_LABELS,
  searchFaqs,
  searchPapers,
  searchQuestions,
  searchTeachers,
  type SearchResult,
  type SearchResultCategory,
} from './data';

const SHOWN_PER_CATEGORY = 8;

/** Where the rest of a long group can be seen. */
const CATEGORY_PAGES: Record<SearchResultCategory, string> = {
  paper: '/papers',
  teacher: '/teachers',
  question: '/questions',
  faq: '/faq',
};

interface Sources {
  papers: Paper[];
  teachers: TeacherListItem[];
  questions: QuestionListItem[];
}

export function GlobalSearch() {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const [text, setText] = useUrlParam('q', { text: true });
  const [sources, setSources] = useState<Sources | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  useSearchTracking('global', text);

  // Teachers and Q&A are for signed-in students, so guests don't load them.
  const load = useCallback(async () => {
    const [papers, teachers, questions] = await Promise.allSettled([
      fetchPapers(),
      signedIn ? fetchTeachers() : Promise.resolve([]),
      signedIn ? fetchQuestions() : Promise.resolve([]),
    ]);
    setSources({
      papers: papers.status === 'fulfilled' ? papers.value : [],
      teachers: teachers.status === 'fulfilled' ? teachers.value : [],
      questions: questions.status === 'fulfilled' ? questions.value : [],
    });
    setMissing([
      ...(papers.status === 'rejected' ? ['papers'] : []),
      ...(teachers.status === 'rejected' ? ['teachers'] : []),
      ...(questions.status === 'rejected' ? ['Q&A'] : []),
    ]);
  }, [signedIn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the requests settle
    if (hasHydrated) void load();
  }, [hasHydrated, load]);

  const query = text.trim();
  const groups: [SearchResultCategory, SearchResult[]][] = query
    ? [
        ['paper', searchPapers(sources?.papers ?? [], query)],
        ['teacher', searchTeachers(sources?.teachers ?? [], query)],
        ['question', searchQuestions(sources?.questions ?? [], query)],
        ['faq', searchFaqs(FAQS, query)],
      ]
    : [];
  const total = groups.reduce((sum, [, items]) => sum + items.length, 0);
  const loading = !sources;

  return (
    <PageShell narrow>
      <PageHeader title="Search" />
      <SearchBar
        value={text}
        onChangeText={setText}
        label="Search NEDHub"
        placeholder="Course, teacher or topic"
        autoFocus
      />
      {hasHydrated && !signedIn && (
        <p className="mt-3 text-sm text-muted">
          Searching papers and the FAQ.{' '}
          <SignInLink className="text-link underline">Sign in</SignInLink> to include teachers and
          Q&amp;A.
        </p>
      )}
      {missing.length > 0 && (
        <ErrorNotice
          message={`We couldn’t search ${missing.join(' or ')} just now, so results may be incomplete.`}
          onRetry={load}
          className="mt-4"
        />
      )}

      {query && (
        <p role="status" className="mt-6 text-sm text-muted">
          {loading ? 'Searching…' : `${plural(total, 'result')} for “${query}”`}
        </p>
      )}

      {query && !loading && total === 0 && missing.length === 0 && (
        <StateMessage
          icon={SearchX}
          title="Nothing found"
          subtitle="Try a course code, part of a name, or fewer words."
        />
      )}

      <div className="mt-4 space-y-8">
        {groups.map(([category, items]) =>
          items.length === 0 ? null : (
            <section key={category}>
              <h2 className="mb-2 text-lg font-bold text-foreground">
                {SEARCH_CATEGORY_LABELS[category]}
              </h2>
              <ul className="divide-y divide-line overflow-hidden rounded-surface border border-line bg-card">
                {items.slice(0, SHOWN_PER_CATEGORY).map((result) => (
                  <li key={result.id}>
                    <Link
                      href={result.href}
                      className="block px-4 py-3 -outline-offset-2 hover:bg-inset sm:px-5"
                    >
                      <span className="block font-semibold text-foreground">{result.title}</span>
                      <span className="mt-0.5 block text-sm text-muted">{result.subtitle}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {items.length > SHOWN_PER_CATEGORY && (
                <Link
                  href={`${CATEGORY_PAGES[category]}?q=${encodeURIComponent(query)}`}
                  className="mt-2 inline-flex min-h-10 items-center text-sm font-semibold text-link hover:underline"
                >
                  See all {items.length} in {SEARCH_CATEGORY_LABELS[category]}
                </Link>
              )}
            </section>
          ),
        )}
      </div>
    </PageShell>
  );
}
