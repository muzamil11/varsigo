import React from 'react';

import { CONTACT_EMAIL } from '@/lib/contact';
import { PageHeader, PageShell } from './Layout';
import { Screen } from './Screen';

/** About, Contact and the policies: a single readable column. */
export function InfoPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Screen>
      <PageShell narrow>
        <PageHeader title={title} description={description} />
        <div className="space-y-9">{children}</div>
      </PageShell>
    </Screen>
  );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xl font-bold text-foreground">{title}</h2>
      <div className="space-y-3 leading-7 text-foreground [&_a]:text-link [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export function ContactEmail() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`} className="[overflow-wrap:anywhere]">
      {CONTACT_EMAIL}
    </a>
  ) : (
    <>the site admin</>
  );
}
