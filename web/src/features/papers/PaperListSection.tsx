'use client';

import { ChevronDown, Download, Eye, FileSearch, MessageCircle, Upload } from 'lucide-react';
import Link from 'next/link';
import React, { useMemo, useState } from 'react';

import {
  Badge,
  Button,
  ButtonLink,
  Chip,
  ChipGroup,
  Combobox,
  SearchBar,
  StateMessage,
} from '@/components';
import type { Department } from '@/features/departments/types';
import { trackEvent } from '@/lib/analytics';
import { plural } from '@/lib/format';
import { useSearchTracking } from '@/lib/useSearchTracking';
import { useUrlParam } from '@/lib/useUrlParam';
import {
  PAPER_KIND_LABELS,
  buildDownloadUrl,
  downloadName,
  matchesPaper,
  type Paper,
  type PaperKind,
} from './data';
import { PaperViewer } from './PaperViewer';

const PAGE_SIZE = 20;

interface PaperListSectionProps {
  papers: Paper[];
  departments: Department[];
  searchLabel: string;
  heading: string;
  /** Off on a subject's own page, where every paper has the same one. */
  showFolder?: boolean;
  /** Placed between the filters and the list: subjects, on /papers. */
  renderAbove?: (state: { search: string; filtered: boolean }) => React.ReactNode;
}

/** Search, filters and list, shared by /papers and each subject page. */
export function PaperListSection({
  papers,
  departments,
  searchLabel,
  heading,
  showFolder = true,
  renderAbove,
}: PaperListSectionProps) {
  const [search, setSearch] = useUrlParam('q', { text: true });
  const [departmentId, setDepartmentId] = useUrlParam('department');
  const [year, setYear] = useUrlParam('year');
  const [kind, setKind] = useUrlParam('type');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [viewing, setViewing] = useState<Paper | null>(null);
  useSearchTracking('papers', search);

  const query = search.trim();
  const filtered = Boolean(query || departmentId || year || kind);
  const departmentName = departments.find((d) => d.id === departmentId)?.name;

  const years = useMemo(
    () => [...new Set(papers.flatMap((p) => p.year ?? []))].sort((a, b) => b - a),
    [papers],
  );
  const results = useMemo(
    () =>
      papers.filter(
        (p) =>
          (!kind || p.kind === kind) &&
          (!year || String(p.year) === year) &&
          (!departmentName || p.department === departmentName) &&
          (!query || matchesPaper(p, query)),
      ),
    [papers, kind, year, departmentName, query],
  );

  const clear = () => {
    setSearch('');
    setDepartmentId('');
    setYear('');
    setKind('');
  };
  const view = (paper: Paper) => {
    setViewing(paper);
    trackEvent('paper_viewed', { kind: paper.kind, folder_id: paper.folderId });
  };

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_15rem_9rem]">
        <div className="sm:col-span-2 lg:col-span-1">
          <SearchBar value={search} onChangeText={setSearch} label={searchLabel} />
        </div>
        <Combobox
          label="Department"
          value={departmentId}
          onChange={setDepartmentId}
          options={[
            { value: '', label: 'All departments' },
            ...departments.map((d) => ({ value: d.id, label: d.name })),
          ]}
        />
        <Combobox
          label="Year"
          value={year}
          onChange={setYear}
          options={[
            { value: '', label: 'Any year' },
            ...years.map((y) => ({ value: String(y), label: String(y) })),
          ]}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <ChipGroup label="Type">
          <Chip label="All types" selected={!kind} onPress={() => setKind('')} />
          {(['past_paper', 'notes'] as PaperKind[]).map((value) => (
            <Chip
              key={value}
              label={value === 'past_paper' ? 'Past papers' : 'Notes'}
              selected={kind === value}
              onPress={() => setKind(value)}
            />
          ))}
        </ChipGroup>
        {filtered && <Button label="Clear filters" variant="ghost" size="sm" onPress={clear} />}
      </div>

      {renderAbove?.({ search: query, filtered })}

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-bold text-foreground">{filtered ? 'Results' : heading}</h2>
          <p role="status" className="text-sm text-muted">
            {plural(results.length, 'paper')}
          </p>
        </div>

        {results.length === 0 ? (
          <div className="rounded-surface border border-line bg-card">
            {papers.length === 0 ? (
              <StateMessage
                icon={FileSearch}
                title="No papers yet"
                subtitle="Yours could be the first one here."
              >
                <ButtonLink href="/papers/upload" icon={Upload} label="Upload a paper" />
              </StateMessage>
            ) : (
              <StateMessage
                icon={FileSearch}
                title="No papers match"
                subtitle="Try fewer words, or clear the filters."
                retryLabel="Clear filters"
                onRetry={clear}
              />
            )}
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-surface border border-line bg-card">
            {results.slice(0, limit).map((paper) => (
              <PaperRow
                key={paper.id}
                paper={paper}
                showFolder={showFolder}
                onView={() => view(paper)}
              />
            ))}
          </ul>
        )}
        {results.length > limit && (
          <div className="mt-5 text-center">
            <Button
              label={`Show more (${results.length - limit} left)`}
              variant="ghost"
              onPress={() => setLimit((n) => n + PAGE_SIZE)}
            />
          </div>
        )}
      </section>

      {viewing && <PaperViewer paper={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function PaperRow({
  paper,
  showFolder,
  onView,
}: {
  paper: Paper;
  showFolder: boolean;
  onView: () => void;
}) {
  const track = () =>
    trackEvent('paper_downloaded', { kind: paper.kind, folder_id: paper.folderId });
  const pages = paper.fileUrls.length;

  return (
    <li className="flex flex-col gap-3 p-4 sm:px-5 md:flex-row md:items-center md:gap-6">
      <div className="min-w-0 flex-1">
        <h3 className="font-bold leading-6 text-foreground [overflow-wrap:anywhere]">
          <Link href={`/papers/${paper.id}`} className="hover:underline">
            {paper.title}
          </Link>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted">
          <Badge tone={paper.kind === 'notes' ? 'neutral' : 'accent'}>
            {PAPER_KIND_LABELS[paper.kind]}
          </Badge>
          {paper.year && <span className="font-semibold text-foreground">{paper.year}</span>}
          <span>{[paper.subject, paper.department].filter(Boolean).join(' · ')}</span>
          {showFolder && paper.folderId && paper.folderName !== paper.subject && (
            <Link href={`/papers/folder/${paper.folderId}`} className="text-link hover:underline">
              {paper.folderName}
            </Link>
          )}
        </div>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm text-muted">
          <span>
            Shared by {paper.uploaderName}, {paper.createdAt}
          </span>
          <Link
            href={`/papers/${paper.id}/questions?title=${encodeURIComponent(paper.title)}`}
            className="inline-flex min-h-8 items-center gap-1.5 text-link hover:underline"
          >
            <MessageCircle size={15} aria-hidden />
            {paper.questionCount > 0 ? plural(paper.questionCount, 'question') : 'Ask about this paper'}
          </Link>
        </p>
      </div>

      <div className="flex shrink-0 gap-2">
        <Button
          label={pages > 1 ? `View ${pages} pages` : 'View'}
          icon={Eye}
          size="sm"
          variant="ghost"
          onPress={onView}
          ariaLabel={`${pages > 1 ? `View ${pages} pages` : 'View'} of ${paper.title}`}
          className="flex-1 md:flex-none"
        />
        {pages === 1 ? (
          <a
            href={buildDownloadUrl(paper.fileUrls[0], downloadName(paper, 0))}
            download
            onClick={track}
            aria-label={`Download ${paper.title}`}
            className="inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-control bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-strong md:flex-none"
          >
            <Download size={15} aria-hidden />
            Download
          </a>
        ) : (
          <details className="group relative flex-1 md:flex-none">
            <summary
              aria-label={`Download ${paper.title}`}
              className="flex min-h-9 items-center justify-center gap-2 rounded-control bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-strong"
            >
              <Download size={15} aria-hidden />
              Download
              <ChevronDown size={15} className="group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="absolute right-0 z-20 mt-1 max-h-64 w-40 overflow-y-auto rounded-control border border-line bg-card p-1 shadow-xl">
              {paper.fileUrls.map((url, i) => (
                <li key={url}>
                  <a
                    href={buildDownloadUrl(url, downloadName(paper, i))}
                    download
                    onClick={track}
                    className="flex min-h-10 items-center rounded-md px-3 text-sm text-foreground hover:bg-inset"
                  >
                    Page {i + 1}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </li>
  );
}
