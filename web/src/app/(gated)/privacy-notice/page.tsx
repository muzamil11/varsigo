'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense } from 'react';

import { Button } from '@/components';
import { AuthStep } from '@/features/auth/AuthStep';
import { safeRedirect } from '@/lib/routing';
import { usePrivacyStore } from '@/store/privacyStore';

const POINTS = [
  ['Your account', 'We store your email and the display name you chose.'],
  ['Posting anonymously', 'Your name isn’t shown on anonymous reviews, questions or answers. They are still linked to your account so we can stop abuse.'],
  ['Papers you upload', 'Anyone can view them once published, with your display name.'],
  ['Lost & Found', 'Contact details you add are shown to signed-in students.'],
];

export default function PrivacyNoticePage() {
  return (
    <Suspense fallback={<AuthStep title="How we use your information">{null}</AuthStep>}>
      <PrivacyNotice />
    </Suspense>
  );
}

function PrivacyNotice() {
  const router = useRouter();
  const redirectTo = useSearchParams().get('redirect');

  return (
    <AuthStep title="How we use your information">
      <dl className="space-y-4">
        {POINTS.map(([term, detail]) => (
          <div key={term}>
            <dt className="font-semibold text-foreground">{term}</dt>
            <dd className="mt-0.5 leading-7 text-muted">{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 leading-7 text-muted">
        We never sell your data. Read the full{' '}
        <Link href="/privacy-policy" className="text-link underline">
          Privacy Policy
        </Link>
        .
      </p>
      <Button
        label="Accept and continue"
        className="mt-6 w-full"
        onPress={() => {
          usePrivacyStore.getState().accept();
          router.replace(safeRedirect(redirectTo) ?? '/');
        }}
      />
    </AuthStep>
  );
}
