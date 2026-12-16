import React from 'react';

import { Screen } from '@/components';
import { GlobalSearch } from '@/features/search/GlobalSearch';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Search',
  description: 'Search past papers, notes, teachers, student questions and the NED FAQ in one place.',
  path: '/search',
});

export default function SearchPage() {
  return (
    <Screen>
      <GlobalSearch />
    </Screen>
  );
}
