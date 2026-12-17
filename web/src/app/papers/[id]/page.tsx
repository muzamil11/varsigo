import { MessageCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import React, { cache } from 'react';

import { BackLink, Badge, PageHeader, PageShell, Screen } from '@/components';
import { fetchPaperById, fetchPapers } from '@/features/papers/api';
import { PAPER_KIND_LABELS, type Paper } from '@/features/papers/data';
import { PaperPages, SharePaper } from '@/features/papers/PaperPages';
import { plural } from '@/lib/format';
import { pageMetadata } from '@/lib/metadata';
import { SITE_URL } from '@/lib/site';

export const revalidate = 300;

/** None at build time: each page is made on its first visit, then reused. */
export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ id: string }>;
}

const getPaper = cache(fetchPaperById);

function describe(paper: Paper): string {
  const kind = paper.kind === 'notes' ? 'notes' : 'past paper';
  const about = [paper.subject, kind, paper.year].filter(Boolean).join(' ');
  return `${about}${paper.department ? `, ${paper.department}` : ''}. View or download it free, shared by NED University students.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const paper = await getPaper(id);
  if (!paper) return { title: 'Paper not found' };
  return pageMetadata({
    title: paper.title,
    description: describe(paper),
    path: `/papers/${paper.id}`,
    image: `/papers/${paper.id}/opengraph-image`,
  });
}

/** Beside the paper on a wide screen, after it on a phone. */
function MorePapers({
  papers,
  subject,
  className,
}: {
  papers: Paper[];
  subject: string | null;
  className: string;
}) {
  if (papers.length === 0) return null;
  return (
    <section className={className}>
      <h2 className="mb-3 text-lg font-bold text-foreground">More from {subject}</h2>
      <ul className="divide-y divide-line rounded-surface border border-line bg-card">
        {papers.map((other) => (
          <li key={other.id}>
            <Link href={`/papers/${other.id}`} className="block px-4 py-3 hover:bg-inset">
              <span className="block font-semibold leading-6 text-foreground [overflow-wrap:anywhere]">
                {other.title}
              </span>
              <span className="block text-sm text-muted">
                {[PAPER_KIND_LABELS[other.kind], other.year].filter(Boolean).join(' · ')}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function PaperPage({ params }: Props) {
  const { id } = await params;
  const paper = await getPaper(id);
  if (!paper) notFound();

  const more = paper.folderId
    ? (await fetchPapers({ folderId: paper.folderId }).catch(() => []))
        .filter((other) => other.id !== paper.id)
        .slice(0, 6)
    : [];

  return (
    <Screen>
      <PageShell>
        {paper.folderId && paper.folderName ? (
          <BackLink href={`/papers/folder/${paper.folderId}`} label={paper.folderName} />
        ) : (
          <BackLink href="/papers" label="All papers" />
        )}
        <PageHeader
          title={paper.title}
          description={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge tone={paper.kind === 'notes' ? 'neutral' : 'accent'}>
                {PAPER_KIND_LABELS[paper.kind]}
              </Badge>
              <span>
                {[paper.year, paper.subject, paper.department].filter(Boolean).join(' · ')}
              </span>
              <span className="basis-full text-sm">
                Shared by {paper.uploaderName}, {paper.createdAt}
              </span>
            </span>
          }
        />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <aside className="space-y-8 lg:sticky lg:top-24 lg:order-2">
            <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
              <SharePaper title={paper.title} url={`${SITE_URL}/papers/${paper.id}`} />
              <Link
                href={`/papers/${paper.id}/questions?title=${encodeURIComponent(paper.title)}`}
                className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold text-link hover:underline"
              >
                <MessageCircle size={17} aria-hidden />
                {paper.questionCount > 0
                  ? plural(paper.questionCount, 'question')
                  : 'Ask about this paper'}
              </Link>
            </div>

            <MorePapers papers={more} subject={paper.folderName} className="hidden lg:block" />
          </aside>
          <PaperPages paper={paper} />
          <MorePapers papers={more} subject={paper.folderName} className="lg:hidden" />
        </div>
      </PageShell>
    </Screen>
  );
}
