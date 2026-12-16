import { Link2 } from 'lucide-react';
import React from 'react';

import { PageHeader, PageShell, Screen, StateMessage } from '@/components';
import { fetchImportantLinks } from '@/features/links/api';
import { LinksGrid } from '@/features/links/LinksGrid';
import { SuggestLinkForm } from '@/features/links/SuggestLinkForm';
import { isBuildTime } from '@/lib/build';
import { pageMetadata } from '@/lib/metadata';

export const revalidate = 60;

export const metadata = pageMetadata({
  title: 'Useful links',
  description: 'Portals, groups and shared drives that NED University students use, checked before they are listed.',
  path: '/links',
});

export default async function LinksPage() {
  let links: Awaited<ReturnType<typeof fetchImportantLinks>> = [];
  try {
    links = await fetchImportantLinks();
  } catch (error) {
    if (!isBuildTime()) throw error;
  }

  return (
    <Screen>
      <PageShell>
        <PageHeader
          title="Useful links"
          description="Portals, groups and shared drives other students rely on. Links for one subject are on that subject’s papers page."
          actions={<SuggestLinkForm />}
        />
        {links.length > 0 ? (
          <LinksGrid links={links} columns />
        ) : (
          <StateMessage icon={Link2} title="No links yet" subtitle="Know a useful one? Suggest it." />
        )}
      </PageShell>
    </Screen>
  );
}
