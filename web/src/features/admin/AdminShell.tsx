'use client';

import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react';

import { CardSkeletonList, PageShell, Screen, SignInLink, StateMessage } from '@/components';
import { useAuthStore } from '@/store/authStore';

const SECTIONS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/reviews', label: 'Reviews' },
  { href: '/admin/uploads', label: 'Papers' },
  { href: '/admin/lost-found', label: 'Lost & Found' },
  { href: '/admin/community', label: 'Reported Q&A' },
  { href: '/admin/links', label: 'Links' },
  { href: '/admin/teachers/list', label: 'Teachers' },
  { href: '/admin/teachers/courses', label: 'Courses' },
  { href: '/admin/teachers', label: 'Departments' },
  { href: '/admin/settings', label: 'Settings' },
];

/** Decides what is shown. Whether a change is allowed is decided by the
 *  admin-action Edge Function, from the verified Firebase token. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const isAdmin = useAuthStore((s) => s.isAdmin());

  if (!hasHydrated) {
    return (
      <Screen>
        <PageShell>
          <CardSkeletonList />
        </PageShell>
      </Screen>
    );
  }

  if (!signedIn || !isAdmin) {
    return (
      <Screen>
        <StateMessage
          icon={ShieldAlert}
          as="h1"
          title="This area is for admins"
          subtitle={
            signedIn
              ? 'You’re signed in with an account that isn’t an admin.'
              : 'Sign in with the admin account to continue.'
          }
        >
          {!signedIn && (
            <SignInLink className="inline-flex min-h-11 items-center rounded-control bg-accent px-5 font-semibold text-white hover:bg-accent-strong">
              Sign in
            </SignInLink>
          )}
        </StateMessage>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageShell>
        <h1 className="mb-4 text-[1.75rem] font-bold tracking-tight text-foreground">Admin</h1>
        <nav aria-label="Admin" className="mb-8 flex flex-wrap gap-1 border-b border-line pb-3">
          {SECTIONS.map((section) => {
            const active = pathname === section.href;
            return (
              <Link
                key={section.href}
                href={section.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-10 items-center rounded-control px-3 text-[0.9375rem] ${
                  active
                    ? 'bg-accent-soft font-semibold text-link'
                    : 'text-muted hover:bg-inset hover:text-foreground'
                }`}
              >
                {section.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </PageShell>
    </Screen>
  );
}
