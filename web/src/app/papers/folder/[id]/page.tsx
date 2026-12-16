import { Upload } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import React, { cache } from 'react';

import { BackLink, ButtonLink, PageHeader, PageShell, Screen } from '@/components';
import { fetchDepartments } from '@/features/departments/api';
import { fetchFolderLinks } from '@/features/links/api';
import { LinksGrid } from '@/features/links/LinksGrid';
import { fetchPaperFolders, fetchPapers } from '@/features/papers/api';
import { PaperListSection } from '@/features/papers/PaperListSection';
import { pageMetadata } from '@/lib/metadata';

export const revalidate = 300;

interface Props {
  params: Promise<{ id: string }>;
}

const getFolder = cache(async (id: string) => (await fetchPaperFolders()).find((f) => f.id === id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const folder = await getFolder(id);
  if (!folder) return { title: 'Subject not found' };
  return pageMetadata({
    title: `${folder.name} past papers and notes`,
    description: `View and download ${folder.name} past papers and notes shared by NED University students.`,
    path: `/papers/folder/${id}`,
  });
}

export default async function PaperFolderPage({ params }: Props) {
  const { id } = await params;
  const folder = await getFolder(id);
  if (!folder) notFound();

  const [papers, departments, links] = await Promise.all([
    fetchPapers({ folderId: id }),
    fetchDepartments(),
    fetchFolderLinks(id),
  ]);

  return (
    <Screen>
      <PageShell>
        <BackLink href="/papers" label="All papers" />
        <PageHeader
          title={folder.name}
          actions={
            <ButtonLink
              href={`/papers/upload?folder=${id}`}
              icon={Upload}
              label="Upload to this subject"
              variant="ghost"
            />
          }
        />
        {links.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 text-xl font-bold text-foreground">Links for this subject</h2>
            <LinksGrid links={links} columns />
          </section>
        )}
        <PaperListSection
          papers={papers}
          departments={departments}
          showFolder={false}
          searchLabel={`Search ${folder.name}`}
          heading="Papers, newest first"
        />
      </PageShell>
    </Screen>
  );
}
