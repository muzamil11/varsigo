'use client';

import { LogIn } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

import { CardSkeletonList, PageShell, Screen, SignInLink, StateMessage } from '@/components';
import { getPostAuthRoute } from '@/lib/routing';
import { useAuthStore } from '@/store/authStore';
import { usePrivacyStore } from '@/store/privacyStore';

const SETUP_STEPS = ['/onboarding-name', '/privacy-notice'];

/** Shows signed-in pages only to signed-in students, and sends anyone who left
 *  sign-up half way back to the step they missed. This decides what is shown;
 *  the Edge Functions decide what is allowed. */
export default function GatedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const ready = useAuthStore((s) => s.hasHydrated);
  const privacyReady = usePrivacyStore((s) => s.hasHydrated);
  const accepted = usePrivacyStore((s) => s.accepted);

  const needsSetup =
    signedIn && privacyReady && (!user?.name || !accepted) && !SETUP_STEPS.includes(pathname);

  useEffect(() => {
    if (!needsSetup) return;
    router.replace(
      getPostAuthRoute(user, accepted, `${window.location.pathname}${window.location.search}`),
    );
  }, [needsSetup, user, accepted, router]);

  if (!ready || !privacyReady || needsSetup) {
    return (
      <Screen>
        <PageShell>
          <CardSkeletonList />
        </PageShell>
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <StateMessage
          icon={LogIn}
          as="h1"
          title="Sign in to see this page"
          subtitle="Teacher reviews, Q&A and uploads are for signed-in students. Papers, the GPA calculator and the FAQ are open to everyone."
        >
          <SignInLink className="inline-flex min-h-11 items-center rounded-control bg-accent px-5 font-semibold text-white hover:bg-accent-strong">
            Sign in with Google
          </SignInLink>
        </StateMessage>
      </Screen>
    );
  }

  return <>{children}</>;
}
