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
      <PageShell className="sm:py-16">
        <div className="mx-auto max-w-[432px]">
          <Card className="sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            {description && <p className="mt-2 leading-7 text-muted">{description}</p>}
            <div className="mt-6">{children}</div>
          </Card>
        </div>
      </PageShell>
    </Screen>
  );
}
