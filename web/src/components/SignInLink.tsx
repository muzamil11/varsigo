'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React from 'react';

import { withRedirect } from '@/lib/routing';

/** Goes to sign-in and comes back to this exact page. The query string is read
 *  on click because filters change it without a navigation. */
export function SignInLink({
  className,
  children,
  onNavigate,
}: {
  className?: string;
  children: React.ReactNode;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <Link
      href={withRedirect('/login', pathname)}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onNavigate?.();
        router.push(withRedirect('/login', `${window.location.pathname}${window.location.search}`));
      }}
    >
      {children}
    </Link>
  );
}
