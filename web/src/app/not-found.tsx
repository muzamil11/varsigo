import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import React from 'react';

import { ButtonLink, Screen, StateMessage } from '@/components';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <Screen>
      <StateMessage
        icon={SearchX}
        as="h1"
        title="Page not found"
        subtitle="The address may be wrong, or what was here has been removed."
      >
        <ButtonLink href="/search" label="Search NEDHub" />
        <ButtonLink href="/" label="Go to home" variant="ghost" />
      </StateMessage>
    </Screen>
  );
}
