'use client';

import { Check } from 'lucide-react';
import React, { useState } from 'react';

import {
  Button,
  Combobox,
  ConfirmDialog,
  ErrorNotice,
  Field,
  INPUT_CLASS,
  StateMessage,
} from '@/components';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  ROW_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';
import {
  addImportantLink,
  approveImportantLink,
  deleteImportantLink,
  fetchAllImportantLinks,
  fetchPendingImportantLinks,
  updateImportantLinkFolder,
} from '@/features/links/api';
import type { ImportantLink, PendingImportantLink } from '@/features/links/data';
import { fetchPaperFolders } from '@/features/papers/api';
import { normalizeUrl } from '@/lib/url';

const load = async (email: string) => {
  const [published, pending, folders] = await Promise.all([
    fetchAllImportantLinks(email),
    fetchPendingImportantLinks(email),
    fetchPaperFolders(),
  ]);
  return { published, pending, folders };
};

export default function AdminLinksPage() {
  const state = useAdminData(load);
  const { busyId, error, run } = useRowAction(state.reload);
  const [deleting, setDeleting] = useState<ImportantLink | null>(null);

  return (
    <AdminLoad state={state} what="the links">
      {({ published, pending, folders }) => {
        const places = [
          { value: '', label: 'Useful links page' },
          ...folders.map((f) => ({ value: f.id, label: f.name })),
        ];
        const row = (link: ImportantLink | PendingImportantLink, isPending: boolean) => (
          <li key={link.id} className={ROW_CLASS}>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-foreground">{link.title}</h3>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm leading-6 text-link underline [overflow-wrap:anywhere]"
              >
                {link.url}
              </a>
              <p className="text-sm text-muted">
                {[
                  link.subtitle,
                  'submittedBy' in link && `Suggested by ${link.submittedBy}, ${link.createdAt}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <Combobox
                label={`Where “${link.title}” appears`}
                value={link.folderId ?? ''}
                onChange={(folderId) =>
                  run(link.id, () => updateImportantLinkFolder(state.email, link.id, folderId || null))
                }
                options={places}
                disabled={busyId === link.id}
                containerClassName="mt-3 max-w-xs"
              />
            </div>
            <div className="flex shrink-0 gap-2">
              {isPending && (
                <Button
                  label="Approve"
                  ariaLabel={`Approve ${link.title}`}
                  size="sm"
                  loading={busyId === link.id}
                  onPress={() => run(link.id, () => approveImportantLink(state.email, link.id))}
                />
              )}
              <Button
                label="Delete"
                ariaLabel={`Delete ${link.title}`}
                size="sm"
                variant="danger"
                disabled={busyId === link.id}
                onPress={() => setDeleting(link)}
              />
            </div>
          </li>
        );

        return (
          <div className="space-y-10">
            <section>
              <AdminHeading title="Suggested links">
                Open each link before approving it.
              </AdminHeading>
              <ErrorNotice message={error} className="mb-4" />
              {pending.length === 0 ? (
                <StateMessage icon={Check} title="Nothing waiting" />
              ) : (
                <ul className={LIST_CLASS}>{pending.map((link) => row(link, true))}</ul>
              )}
            </section>
            <AddLink email={state.email} places={places} onAdded={state.reload} />
            <section>
              <AdminHeading title="Published links" />
              {published.length === 0 ? (
                <p className="text-muted">None yet.</p>
              ) : (
                <ul className={LIST_CLASS}>{published.map((link) => row(link, false))}</ul>
              )}
            </section>
            {deleting && (
              <ConfirmDialog
                title={`Delete “${deleting.title}”?`}
                confirmLabel="Delete link"
                onClose={() => setDeleting(null)}
                onConfirm={async () => {
                  await deleteImportantLink(state.email, deleting.id);
                  await state.reload();
                }}
              >
                This can’t be undone.
              </ConfirmDialog>
            )}
          </div>
        );
      }}
    </AdminLoad>
  );
}

function AddLink({
  email,
  places,
  onAdded,
}: {
  email: string;
  places: { value: string; label: string }[];
  onAdded: () => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [folderId, setFolderId] = useState('');
  const { busyId, error, run } = useRowAction(onAdded);
  const link = normalizeUrl(url);

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !link) return;
    void run('add', async () => {
      await addImportantLink({
        adminEmail: email,
        title: title.trim(),
        url: link,
        subtitle: subtitle.trim() || undefined,
        folderId: folderId || null,
      });
      setTitle('');
      setUrl('');
      setSubtitle('');
    });
  };

  return (
    <section>
      <AdminHeading title="Add a link" />
      <form onSubmit={add} className="space-y-4 rounded-surface border border-line bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required>
            {(props) => (
              <input
                {...props}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            )}
          </Field>
          <Field
            label="Web address"
            error={url && !link ? 'Enter a full web address.' : null}
            required
          >
            {(props) => (
              <input
                {...props}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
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
          <Field label="Where it appears">
            {(props) => (
              <Combobox {...props} value={folderId} onChange={setFolderId} options={places} />
            )}
          </Field>
        </div>
        <ErrorNotice message={error} />
        <Button
          type="submit"
          label="Add link"
          loading={busyId === 'add'}
          disabled={!title.trim() || !link}
        />
      </form>
    </section>
  );
}
