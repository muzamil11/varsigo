import Link from 'next/link';
import React from 'react';

import { ORGANIZATION } from '@/lib/organization';
import { APP_CONTAINER_CLASS } from './Layout';
import { INFO_LINKS, NAV_LINKS } from './navigation';
import { OrgMark } from './OrgMark';

function FooterLinks({ title, links }: { title: string; links: typeof NAV_LINKS }) {
  return (
    <nav aria-label={title}>
      <p className="mb-1 text-sm font-semibold text-foreground">{title}</p>
      <ul className="flex flex-wrap gap-x-5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-9 items-center text-sm text-muted hover:text-foreground hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="mt-12 border-t border-line bg-card">
      <div className={`${APP_CONTAINER_CLASS} grid gap-6 py-8 md:grid-cols-[1fr_auto] md:gap-12`}>
        <div className="max-w-md">
          <p className="flex items-center gap-2 font-bold text-foreground">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-linear-to-br from-navy to-accent">
              <OrgMark size={12} color="#FFFFFF" />
            </span>
            NEDHub
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            {ORGANIZATION.tagline} {ORGANIZATION.name} by a student. {ORGANIZATION.disclaimer}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Usage analytics are anonymous: we never send names, emails or what you search for.
          </p>
        </div>
        <div className="space-y-4">
          <FooterLinks title="Explore" links={NAV_LINKS} />
          <FooterLinks title="NEDHub" links={INFO_LINKS} />
        </div>
      </div>
    </footer>
  );
}
