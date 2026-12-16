import React from 'react';

import { Card, PageShell, Screen } from '@/components';

/** Shared frame for sign-in, name and privacy steps. */
export function AuthStep({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Screen>
      <PageShell narrow className="max-w-[480px] sm:py-16">
        <Card className="sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
          {description && <p className="mt-2 leading-7 text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </Card>
      </PageShell>
    </Screen>
  );
}
