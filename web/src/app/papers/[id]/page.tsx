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
      <PageShell narrow>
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
              <span>{[paper.year, paper.subject, paper.department].filter(Boolean).join(' · ')}</span>
              <span className="basis-full text-sm">
                Shared by {paper.uploaderName}, {paper.createdAt}
              </span>
            </span>
          }
        />
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <SharePaper title={paper.title} url={`${SITE_URL}/papers/${paper.id}`} />
          <Link
            href={`/papers/${paper.id}/questions?title=${encodeURIComponent(paper.title)}`}
            className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold text-link hover:underline"
          >
            <MessageCircle size={17} aria-hidden />
            {paper.questionCount > 0 ? plural(paper.questionCount, 'question') : 'Ask about this paper'}
          </Link>
        </div>

        <PaperPages paper={paper} />

        {more.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 text-xl font-bold text-foreground">More from {paper.folderName}</h2>
            <ul className="divide-y divide-line rounded-surface border border-line bg-card">
              {more.map((other) => (
                <li key={other.id}>
                  <Link href={`/papers/${other.id}`} className="block px-5 py-3.5 hover:bg-inset">
                    <span className="block font-semibold text-foreground [overflow-wrap:anywhere]">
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
        )}
      </PageShell>
    </Screen>
  );
}
