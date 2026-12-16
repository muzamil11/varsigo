'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useState } from 'react';

import { Button, ErrorNotice, Field, INPUT_CLASS } from '@/components';
import { updateUserName } from '@/features/auth/api';
import { AuthStep } from '@/features/auth/AuthStep';
import { messageOf } from '@/lib/errors';
import { getPostAuthRoute } from '@/lib/routing';
import { useAuthStore } from '@/store/authStore';
import { usePrivacyStore } from '@/store/privacyStore';

const MAX_NAME_LENGTH = 60;

export default function OnboardingNamePage() {
  return (
    <Suspense fallback={<AuthStep title="Choose your display name">{null}</AuthStep>}>
      <NameForm />
    </Suspense>
  );
}

/** First-time setup, and where "Edit display name" in the account menu goes. */
function NameForm() {
  const router = useRouter();
  const redirectTo = useSearchParams().get('redirect');
  const user = useAuthStore((s) => s.user);
  const [editing] = useState(Boolean(user?.name));
  const [name, setName] = useState(user?.name ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || !user) return;
    setLoading(true);
    setError(null);
    try {
      const updated = await updateUserName(user.id, trimmed);
      useAuthStore.getState().updateUser(updated);
      router.replace(getPostAuthRoute(updated, usePrivacyStore.getState().accepted, redirectTo));
    } catch (err) {
      setError(messageOf(err));
      setLoading(false);
    }
  };

  return (
    <AuthStep
      title={editing ? 'Edit your display name' : 'Choose your display name'}
      description="Shown on papers you share, and on reviews, questions and answers you don’t post anonymously."
    >
      <form onSubmit={save} className="space-y-5">
        <Field
          label="Display name"
          hint={editing ? 'Changing it also updates what you’ve already posted under your name.' : undefined}
          required
        >
          {(props) => (
            <input
              {...props}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="name"
              className={INPUT_CLASS}
            />
          )}
        </Field>
        <ErrorNotice message={error} />
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            label={editing ? 'Save name' : 'Continue'}
            loading={loading}
            disabled={!name.trim()}
          />
          {editing && <Button label="Cancel" variant="ghost" onPress={() => router.back()} />}
        </div>
      </form>
    </AuthStep>
  );
}
