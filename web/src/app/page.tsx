import {
  Calculator,
  ChevronRight,
  FileText,
  HelpCircle,
  MessageCircle,
  PackageSearch,
  Search,
  Upload,
  Users,
} from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import React from 'react';

import { APP_CONTAINER_CLASS, ButtonLink, PageShell, Screen, SectionHeading } from '@/components';
import { FAQS } from '@/features/faq/data';
import { fetchImportantLinks } from '@/features/links/api';
import { LinksGrid } from '@/features/links/LinksGrid';
import { fetchPapers } from '@/features/papers/api';
import { PAPER_KIND_LABELS } from '@/features/papers/data';
import { isBuildTime } from '@/lib/build';

export const revalidate = 60;

const TASKS = [
  { href: '/papers', icon: FileText, title: 'Past papers', detail: 'View and download, no sign-in' },
  { href: '/teachers', icon: Users, title: 'Teacher reviews', detail: 'Ratings by course and department' },
  { href: '/questions', icon: MessageCircle, title: 'Q&A', detail: 'Ask other NED students' },
  { href: '/gpa-calculator', icon: Calculator, title: 'GPA calculator', detail: 'Semester GPA and new CGPA' },
  { href: '/lost-found', icon: PackageSearch, title: 'Lost & Found', detail: 'Report or look for an item' },
  { href: '/faq', icon: HelpCircle, title: 'FAQ', detail: 'Admissions, results, transcripts' },
];

// The ones current students run into, not admissions.
const COMMON_QUESTIONS = ['gen17', 'gen9', 'gen15', 'gen11'].flatMap(
  (id) => FAQS.find((faq) => faq.id === id) ?? [],
);

async function loadHome() {
  try {
    const [papers, links] = await Promise.all([fetchPapers(), fetchImportantLinks()]);
    return { papers: papers.slice(0, 5), links: links.slice(0, 4) };
  } catch (error) {
    if (!isBuildTime()) throw error;
    return { papers: [], links: [] };
  }
}

export default async function HomePage() {
  const { papers, links } = await loadHome();

  return (
    <Screen>
      <section className="bg-navy text-white">
        <div className={`${APP_CONTAINER_CLASS} pb-16 pt-10 sm:pb-20 sm:pt-14`}>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl sm:leading-[1.1]">
            Papers, teacher reviews and answers from NED students
          </h1>
          <Form action="/search" role="search" className="mt-6 flex max-w-2xl gap-2 sm:mt-8">
            <div className="relative min-w-0 flex-1">
              <Search
                size={19}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#52607a]"
                aria-hidden
              />
              <input
                type="search"
                name="q"
                aria-label="Search NEDHub"
                placeholder="Course, teacher or topic"
                className="h-13 w-full rounded-control bg-white pl-11 pr-3 text-base text-[#101b33] placeholder:text-[#52607a] focus-visible:outline-white"
              />
            </div>
            <button
              type="submit"
              className="h-13 shrink-0 rounded-control bg-accent px-5 font-semibold text-white hover:bg-accent-strong focus-visible:outline-white"
            >
              Search
            </button>
          </Form>
        </div>
      </section>

      <PageShell className="!pt-0">
        <nav aria-label="Popular tasks" className="-mt-9 sm:-mt-10">
          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-surface border border-line bg-line lg:grid-cols-3">
            {TASKS.map((task) => (
              <li key={task.href} className="bg-card">
                <Link
                  href={task.href}
                  className="flex h-full flex-col gap-2 p-4 -outline-offset-2 hover:bg-inset sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                >
                  <task.icon size={22} className="shrink-0 text-link" aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-bold text-foreground">{task.title}</span>
                    <span className="mt-0.5 block text-sm leading-5 text-muted">{task.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section>
            <SectionHeading title="Recently added papers" href="/papers" linkLabel="All papers" />
            {papers.length === 0 ? (
              <p className="text-muted">
                New papers will be listed here.{' '}
                <Link href="/papers/upload" className="text-link underline">
                  Share one
                </Link>{' '}
                to get started.
              </p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-surface border border-line bg-card">
                {papers.map((paper) => (
                  <li key={paper.id}>
                    <Link
                      href={`/papers?q=${encodeURIComponent(paper.title)}`}
                      className="flex items-center gap-3 px-4 py-3.5 -outline-offset-2 hover:bg-inset sm:px-5"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-foreground">{paper.title}</span>
                        <span className="mt-0.5 block text-sm text-muted">
                          {[PAPER_KIND_LABELS[paper.kind], paper.department, paper.createdAt]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-surface bg-accent-soft px-5 py-4">
              <p className="text-foreground">Have a paper the next batch could use?</p>
              <ButtonLink href="/papers/upload" icon={Upload} label="Upload a paper" size="sm" />
            </div>
          </section>

          <div className="space-y-12">
            {links.length > 0 && (
              <section>
                <SectionHeading title="Useful links" href="/links" linkLabel="All links" />
                <LinksGrid links={links} />
              </section>
            )}
            <section>
              <SectionHeading title="Common questions" href="/faq" linkLabel="All FAQs" />
              <ul className="space-y-1">
                {COMMON_QUESTIONS.map((faq) => (
                  <li key={faq.id}>
                    <Link
                      href={`/faq#${faq.id}`}
                      className="flex min-h-11 items-center py-1.5 leading-6 text-link hover:underline"
                    >
                      {faq.question}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </PageShell>
    </Screen>
  );
}
