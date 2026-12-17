import React from 'react';

import { Screen } from '@/components';
import { fetchDepartments } from '@/features/departments/api';
import { fetchPaperFolders, fetchPapers } from '@/features/papers/api';
import { PaperBrowser, type PapersData } from '@/features/papers/PaperBrowser';
import { isBuildTime } from '@/lib/build';
import { pageMetadata } from '@/lib/metadata';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Past papers and notes',
  description:
    'View and download NED University past papers and notes shared by students, by subject, department and year.',
  path: '/papers',
});

export default async function PapersPage() {
  let initial: PapersData | null = null;
  try {
    const [papers, departments, folders] = await Promise.all([
      fetchPapers(),
      fetchDepartments(),
      fetchPaperFolders(),
    ]);
    initial = { papers, departments, folders };
  } catch (error) {
    if (!isBuildTime()) throw error;
  }

  return (
    <Screen>
      <PaperBrowser initial={initial} />
    </Screen>
  );
}
