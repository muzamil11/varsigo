'use client';

import { CloudOff, Folder, Upload } from 'lucide-react';
import Link from 'next/link';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ButtonLink, CardSkeletonList, PageHeader, PageShell, StateMessage } from '@/components';
import { fetchDepartments } from '@/features/departments/api';
import type { Department } from '@/features/departments/types';
import { messageOf } from '@/lib/errors';
import { plural } from '@/lib/format';
import { fetchPaperFolders, fetchPapers } from './api';
import type { Paper, PaperFolder } from './data';
import { PaperListSection } from './PaperListSection';

export interface PapersData {
  papers: Paper[];
  departments: Department[];
  folders: PaperFolder[];
}

/** `initial` is null when the server had no data to render with. */
export function PaperBrowser({ initial }: { initial: PapersData | null }) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  // The page is cached for a few minutes, so check for newer papers once it is
  // open. If that fails the cached list stays; it is still useful.
  const load = useCallback(async () => {
    try {
      const [papers, departments, folders] = await Promise.all([
        fetchPapers(),
        fetchDepartments(),
        fetchPaperFolders(),
      ]);
      setData({ papers, departments, folders });
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the request resolves
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const { folderId } of data?.papers ?? []) {
      if (folderId) map.set(folderId, (map.get(folderId) ?? 0) + 1);
    }
    return map;
  }, [data]);

  return (
    <PageShell>
      <PageHeader
        title="Past papers and notes"
        description="View or download anything here without signing in."
        actions={<ButtonLink href="/papers/upload" icon={Upload} label="Upload a paper" />}
      />

      {!data ? (
        error ? (
          <StateMessage
            icon={CloudOff}
            title="We couldn’t load the papers"
            subtitle={error}
            onRetry={load}
          />
        ) : (
          <CardSkeletonList count={6} />
        )
      ) : (
        <PaperListSection
          papers={data.papers}
          departments={data.departments}
          searchLabel="Search by title, subject or course"
          heading="All papers, newest first"
          renderAbove={({ search, filtered }) => {
            const folders = filtered
              ? data.folders.filter((f) => search && f.name.toLowerCase().includes(search.toLowerCase()))
              : data.folders;
            if (folders.length === 0) return null;
            return (
              <section className="mt-8">
                <h2 className="mb-3 text-xl font-bold text-foreground">Subjects</h2>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {folders.map((folder) => (
                    <li key={folder.id} className="min-w-0">
                      <Link
                        href={`/papers/folder/${folder.id}`}
                        className="flex min-h-14 items-center gap-3 rounded-surface border border-line bg-card px-4 py-2.5 hover:bg-inset"
                      >
                        <Folder size={20} className="shrink-0 text-link" aria-hidden />
                        <span className="min-w-0 flex-1 font-semibold text-foreground [overflow-wrap:anywhere]">
                          {folder.name}
                        </span>
                        <span className="shrink-0 text-sm text-muted">
                          {plural(counts.get(folder.id) ?? 0, 'paper')}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          }}
        />
      )}
    </PageShell>
  );
}
