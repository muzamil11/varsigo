'use client';

import { Plus } from 'lucide-react';
import React, { useState } from 'react';

import { Button, Dialog, ErrorNotice, Field, INPUT_CLASS, Notice, SignInLink } from '@/components';
import { messageOf } from '@/lib/errors';
import { normalizeUrl } from '@/lib/url';
import { useAuthStore } from '@/store/authStore';
import { suggestImportantLink } from './api';

export function SuggestLinkForm() {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const user = useAuthStore((s) => s.user);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<'review' | 'published' | null>(null);

  const titleError = checked && !title.trim() ? 'Give the link a title.' : null;
  const urlError =
    checked && !normalizeUrl(url) ? 'Enter a full web address, such as https://example.com.' : null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setChecked(true);
    const link = normalizeUrl(url);
    if (!user || !title.trim() || !link) return;
    setSubmitting(true);
    setError(null);
    try {
      const { published } = await suggestImportantLink({
        userId: user.id,
        title: title.trim(),
        url: link,
        subtitle: subtitle.trim() || undefined,
      });
      setTitle('');
      setUrl('');
      setSubtitle('');
      setChecked(false);
      setResult(published ? 'published' : 'review');
      setOpen(false);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!hasHydrated) return <div className="h-11" />;

  if (!signedIn) {
    return (
      <SignInLink className="inline-flex min-h-11 items-center rounded-control border border-line bg-card px-5 font-semibold text-foreground hover:bg-inset">
        Sign in to suggest a link
      </SignInLink>
    );
  }

  return (
    <div>
      <Button
        label="Suggest a link"
        icon={Plus}
        onPress={() => {
          setOpen(true);
          setResult(null);
        }}
      />
      {result && (
        <Notice tone="ok" className="mt-3">
          {result === 'published'
            ? 'Thanks. Your link will appear here within a minute.'
            : 'Thanks. An admin will check your link before it appears here.'}
        </Notice>
      )}
      {open && (
        <Dialog title="Suggest a link" onClose={() => setOpen(false)} busy={submitting}>
          <form onSubmit={submit} noValidate className="space-y-5">
            <Field label="Title" error={titleError} required>
              {(props) => (
                <input
                  {...props}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="CS batch 2026 WhatsApp group"
                  className={INPUT_CLASS}
                />
              )}
            </Field>
            <Field label="Web address" error={urlError} required>
              {(props) => (
                <input
                  {...props}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  className={INPUT_CLASS}
                />
              )}
            </Field>
            <Field label="Short description" optional>
              {(props) => (
                <input
                  {...props}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              )}
            </Field>
            <p className="text-sm leading-6 text-muted">
              Links are public once published. Leave out anything meant only for your class.
            </p>
            <ErrorNotice message={error} />
            <div className="flex justify-end gap-2">
              <Button
                label="Cancel"
                variant="ghost"
                onPress={() => setOpen(false)}
                disabled={submitting}
              />
              <Button type="submit" label="Send link" loading={submitting} />
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
