'use client';

import { CloudOff } from 'lucide-react';
import React, { useEffect } from 'react';

import { ButtonLink, Screen, StateMessage } from '@/components';

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Screen>
      <StateMessage
        icon={CloudOff}
        as="h1"
        title="We couldn’t load this page"
        subtitle="It may be a short outage or your connection. Nothing you’ve already submitted is lost."
        onRetry={unstable_retry}
      >
        <ButtonLink href="/" label="Go to home" variant="ghost" />
      </StateMessage>
    </Screen>
  );
}
