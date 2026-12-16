import React from 'react';

import { Screen } from '@/components';
import { LostFoundPage } from '@/features/lost-found/LostFoundPage';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Lost & Found',
  description: 'Report something you lost or found on an NED University campus, and contact the other student.',
  path: '/lost-found',
});

export default function LostFoundRoute() {
  return (
    <Screen>
      <LostFoundPage />
    </Screen>
  );
}
