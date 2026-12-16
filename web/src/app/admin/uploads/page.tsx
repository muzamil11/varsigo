'use client';

import { Check, SearchX, X } from 'lucide-react';
import React, { useState } from 'react';

import { Button, ConfirmDialog, ErrorNotice, SearchBar, StateMessage } from '@/components';
import { AddNameForm } from '@/features/admin/AddNameForm';
import { AdminUploadRow } from '@/features/admin/AdminUploadRow';
import {
  addFolder,
  approveUpload,
  deleteFolder,
  fetchAdminDepartments,
  fetchAdminFolders,
  fetchApprovedUploads,
  fetchPendingUploads,
  rejectUpload,
  updateUpload,
} from '@/features/admin/api';
import type { AdminFolder, AdminUpload } from '@/features/admin/data';
import {
  AdminHeading,
  AdminLoad,
  LIST_CLASS,
  useAdminData,
  useRowAction,
} from '@/features/admin/ui';

const SHOWN = 20;

const load = async (email: string) => {
  const [pending, published, departments, folders] = await Promise.all([
    fetchPendingUploads(email),
    fetchApprovedUploads(email),
    fetchAdminDepartments(email),
    fetchAdminFolders(email),
  ]);
  return { pending, published, departments, folders };
};

export default function AdminUploadsPage() {
  const state = useAdminData(load);
  const { busyId, error, run } = useRowAction(state.reload);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(SHOWN);
  const [deletingPaper, setDeletingPaper] = useState<AdminUpload | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<AdminFolder | null>(null);

  return (
    <AdminLoad state={state} what="the papers">
      {({ pending, published, departments, folders }) => {
        const query = search.trim().toLowerCase();
        const results = published.filter((u) =>
          `${u.title} ${u.subject} ${u.folder ?? ''} ${u.year ?? ''}`.toLowerCase().includes(query),
        );
        const row = (upload: AdminUpload, isPending: boolean) => (
          <AdminUploadRow
            key={upload.id}
            upload={upload}
            departments={departments}
            folders={folders}
            busy={busyId === upload.id}
            onApprove={
              isPending
                ? () => run(upload.id, () => approveUpload(state.email, upload.id))
                : undefined
            }
            onDelete={() => setDeletingPaper(upload)}
            onSave={async (input) => {
              await updateUpload(state.email, upload.id, input);
              await state.reload();
            }}
          />
        );

        return (
          <div className="space-y-10">
            <section>
              <AdminHeading title="Papers to check">
                Look through every page, and set the subject before approving.
              </AdminHeading>
              <ErrorNotice message={error} className="mb-4" />
              {pending.length === 0 ? (
                <StateMessage icon={Check} title="Nothing waiting" />
              ) : (
                <ul className={LIST_CLASS}>{pending.map((upload) => row(upload, true))}</ul>
              )}
            </section>

            <section>
              <AdminHeading title="Subjects">
                Students browse papers by these. A paper’s subject is set when you edit it.
              </AdminHeading>
              <AddNameForm
                label="New subject"
                onAdd={(name) => addFolder(state.email, name)}
                onAdded={state.reload}
              />
              <ul className="flex flex-wrap gap-2">
                {folders.map((folder) => (
                  <li
                    key={folder.id}
                    className="flex items-center rounded-control border border-line bg-card pl-3 text-sm font-semibold text-foreground"
                  >
                    {folder.name}
                    <button
                      type="button"
                      onClick={() => setDeletingFolder(folder)}
                      aria-label={`Delete subject ${folder.name}`}
                      className="flex h-10 w-10 items-center justify-center rounded-control text-muted hover:text-danger"
                    >
                      <X size={16} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <AdminHeading title={`Published papers (${published.length})`} />
              <div className="mb-4 max-w-md">
                <SearchBar value={search} onChangeText={setSearch} label="Find a published paper" />
              </div>
              {results.length === 0 ? (
                <StateMessage icon={SearchX} title="No papers" />
              ) : (
                <ul className={LIST_CLASS}>
                  {results.slice(0, limit).map((upload) => row(upload, false))}
                </ul>
              )}
              {results.length > limit && (
                <Button
                  label={`Show more (${results.length - limit} left)`}
                  variant="ghost"
                  onPress={() => setLimit((n) => n + SHOWN)}
                  className="mt-4"
                />
              )}
            </section>

            {deletingPaper && (
              <ConfirmDialog
                title={`Delete “${deletingPaper.title}”?`}
                confirmLabel="Delete paper"
                onClose={() => setDeletingPaper(null)}
                onConfirm={async () => {
                  await rejectUpload(state.email, deletingPaper.id);
                  await state.reload();
                }}
              >
                It’s removed from NEDHub for good, and the student isn’t told.
              </ConfirmDialog>
            )}
            {deletingFolder && (
              <ConfirmDialog
                title={`Delete the subject ${deletingFolder.name}?`}
                confirmLabel="Delete subject"
                onClose={() => setDeletingFolder(null)}
                onConfirm={async () => {
                  await deleteFolder(state.email, deletingFolder.id);
                  await state.reload();
                }}
              >
                Its papers stay published, but won’t belong to a subject. Its links move to Useful
                links. Links to its page will stop working.
              </ConfirmDialog>
            )}
          </div>
        );
      }}
    </AdminLoad>
  );
}
