'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';

import { Button, CardSkeletonList, ErrorNotice } from '@/components';
import { AuthStep } from '@/features/auth/AuthStep';
import { upsertUserByGoogle } from '@/features/auth/api';
import { completeGoogleRedirectSignIn, signInWithGoogle } from '@/features/auth/google';
import { trackEvent } from '@/lib/analytics';
import { messageOf } from '@/lib/errors';
import { firebaseAuth } from '@/lib/firebase';
import { getPostAuthRoute } from '@/lib/routing';
import { useAuthStore } from '@/store/authStore';
import { usePrivacyStore } from '@/store/privacyStore';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthStep title="Sign in to NEDHub">
          <CardSkeletonList count={1} />
        </AuthStep>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  // Starts true: on mobile we might be landing back here right after a
  // signInWithRedirect() round trip to Google, and shouldn't flash the
  // plain "Continue with Google" button before that's checked.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const finishSignIn = async (firebaseUser: FirebaseUser) => {
    if (!firebaseUser.email) {
      throw new Error('Your Google account has no email attached. Please try a different account.');
    }

    const supabaseUser = await upsertUserByGoogle({
      firebaseUid: firebaseUser.uid,
      email: firebaseUser.email,
    });
    useAuthStore.getState().setUser(firebaseUser.uid, supabaseUser);
    trackEvent('signin_completed');
    // `loading` stays on, so the button keeps its spinner until the next page.
    router.replace(getPostAuthRoute(supabaseUser, usePrivacyStore.getState().accepted, redirectTo));
  };

  // Picks up the result of a mobile signInWithGoogle() redirect — a no-op
  // (resolves null) on a normal, non-redirect page load.
  useEffect(() => {
    let cancelled = false;
    completeGoogleRedirectSignIn()
      .then(async (firebaseUser) => {
        if (cancelled) return;
        if (firebaseUser) {
          await finishSignIn(firebaseUser);
          return;
        }
        // Already signed in, with a live Firebase session: nothing to do here.
        // A saved profile without one means the session expired, so stay.
        await firebaseAuth.authStateReady();
        if (cancelled) return;
        const { user, isAuthenticated } = useAuthStore.getState();
        if (firebaseAuth.currentUser && isAuthenticated()) {
          router.replace(getPostAuthRoute(user, usePrivacyStore.getState().accepted, redirectTo));
          return;
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(messageOf(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    trackEvent('signin_started');
    try {
      const firebaseUser = await signInWithGoogle();
      // null means signInWithGoogle() kicked off a mobile redirect instead
      // — the browser is already navigating to Google, nothing more to do.
      if (firebaseUser) {
        await finishSignIn(firebaseUser);
      }
    } catch (err) {
      setError(messageOf(err));
      setLoading(false);
    }
  };

  return (
    <AuthStep
      title="Sign in to NEDHub"
      description="Use your Google account to read teacher reviews, ask questions, upload papers and report lost items."
    >
      <ErrorNotice message={error} className="mb-4" />
      <Button
        label="Continue with Google"
        onPress={handleGoogleSignIn}
        loading={loading}
        className="w-full"
      />
      <p className="mt-5 text-sm leading-6 text-muted">
        We store your email and the display name you choose. By continuing you agree to the{' '}
        <Link href="/terms" className="text-link underline">
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy-policy" className="text-link underline">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthStep>
  );
}
