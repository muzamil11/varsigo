'use client';

import React, { useState } from 'react';

import { Button, Combobox, ErrorNotice, Field, INPUT_CLASS } from '@/components';
import {
  getPaperFileType,
  PAPER_KIND_LABELS,
  type PaperKind,
} from '@/features/papers/data';
import { messageOf } from '@/lib/errors';
import type { UpdateUploadInput } from './api';
import type { AdminDepartment, AdminFolder, AdminUpload } from './data';
import { ROW_CLASS } from './ui';

interface AdminUploadRowProps {
  upload: AdminUpload;
  departments: AdminDepartment[];
  folders: AdminFolder[];
  busy: boolean;
  /** Only for papers still waiting. */
  onApprove?: () => void;
  onDelete: () => void;
  onSave: (input: UpdateUploadInput) => Promise<void>;
}

export function AdminUploadRow({
  upload,
  departments,
  folders,
  busy,
  onApprove,
  onDelete,
  onSave,
}: AdminUploadRowProps) {
  const [open, setOpen] = useState<'edit' | 'preview' | null>(null);
  const pages = upload.fileUrls.length;
  const viewLabel = open === 'preview' ? 'Hide' : pages > 1 ? `View ${pages} pages` : 'View';

  return (
    <li>
      <div className={ROW_CLASS}>
        <div className="min-w-0">
          <h3 className="font-bold text-foreground [overflow-wrap:anywhere]">{upload.title}</h3>
          <p className="mt-0.5 text-sm leading-6 text-muted">
            {[
              PAPER_KIND_LABELS[upload.kind],
              upload.year,
              upload.subject,
              upload.department,
              upload.folder ? `In ${upload.folder}` : 'Not in a subject',
              upload.createdAt,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            label={viewLabel}
            ariaLabel={`${viewLabel} of ${upload.title}`}
            size="sm"
            variant="ghost"
            onPress={() => setOpen(open === 'preview' ? null : 'preview')}
          />
          <Button
            label="Edit"
            ariaLabel={`Edit ${upload.title}`}
            size="sm"
            variant="ghost"
            disabled={open === 'edit'}
            onPress={() => setOpen('edit')}
          />
          {onApprove && (
            <Button
              label="Approve"
              ariaLabel={`Approve ${upload.title}`}
              size="sm"
              loading={busy}
              onPress={onApprove}
            />
          )}
          <Button
            label={onApprove ? 'Reject' : 'Delete'}
            ariaLabel={`${onApprove ? 'Reject' : 'Delete'} ${upload.title}`}
            size="sm"
            variant="danger"
            disabled={busy}
            onPress={onDelete}
          />
        </div>
      </div>

      {open === 'preview' && (
        <div className="space-y-3 px-4 pb-4 sm:px-5">
          {upload.fileUrls.map((url, index) =>
            getPaperFileType(url) === 'image' ? (
              // eslint-disable-next-line @next/next/no-img-element -- student upload of unknown size
              <img
                key={url}
                src={url}
                alt={`${upload.title}, page ${index + 1}`}
                className="max-h-[32rem] w-full rounded-control border border-line bg-inset object-contain"
              />
            ) : (
              <iframe
                key={url}
                src={url}
                title={`${upload.title}, page ${index + 1}`}
                className="h-[32rem] w-full rounded-control border border-line"
              />
            ),
          )}
        </div>
      )}
      {open === 'edit' && (
        <EditForm
          upload={upload}
          departments={departments}
          folders={folders}
          onSave={onSave}
          onClose={() => setOpen(null)}
        />
      )}
    </li>
  );
}

function EditForm({
  upload,
  departments,
  folders,
  onSave,
  onClose,
}: Pick<AdminUploadRowProps, 'upload' | 'departments' | 'folders' | 'onSave'> & {
  onClose: () => void;
}) {
  const [title, setTitle] = useState(upload.title);
  const [subject, setSubject] = useState(upload.subject);
  const [departmentId, setDepartmentId] = useState(upload.departmentId ?? '');
  const [year, setYear] = useState(upload.year?.toString() ?? '');
  const [kind, setKind] = useState<PaperKind>(upload.kind);
  const [folderId, setFolderId] = useState(upload.folderId ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const yearError =
    year && (Number(year) < 1950 || Number(year) > new Date().getFullYear() + 1)
      ? 'Enter a valid year.'
      : null;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !subject.trim() || yearError) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: title.trim(),
        subject: subject.trim(),
        departmentId: departmentId || null,
        year: year ? Number(year) : null,
        kind,
        folderId: folderId || null,
      });
      onClose();
    } catch (err) {
      setError(messageOf(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4 bg-inset px-4 py-5 sm:px-5">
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
        <Field label="Subject text" hint="What the student wrote" required>
          {(props) => (
            <input
              {...props}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={INPUT_CLASS}
            />
          )}
        </Field>
        <Field label="Listed under">
          {(props) => (
            <Combobox
              {...props}
              value={folderId}
              onChange={setFolderId}
              options={[
                { value: '', label: 'No subject' },
                ...folders.map((f) => ({ value: f.id, label: f.name })),
              ]}
            />
          )}
        </Field>
        <Field label="Department">
          {(props) => (
            <Combobox
              {...props}
              value={departmentId}
              onChange={setDepartmentId}
              options={[
                { value: '', label: 'No department' },
                ...departments.map((d) => ({ value: d.id, label: d.name })),
              ]}
            />
          )}
        </Field>
        <Field label="Type">
          {(props) => (
            <Combobox
              {...props}
              value={kind}
              onChange={(value) => setKind(value as PaperKind)}
              options={[
                { value: 'past_paper', label: PAPER_KIND_LABELS.past_paper },
                { value: 'notes', label: PAPER_KIND_LABELS.notes },
              ]}
            />
          )}
        </Field>
        <Field label="Year" error={yearError} optional>
          {(props) => (
            <input
              {...props}
              value={year}
              onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric"
              className={INPUT_CLASS}
            />
          )}
        </Field>
      </div>
      <ErrorNotice message={error} />
      <div className="flex gap-2">
        <Button type="submit" label="Save" loading={saving} />
        <Button label="Cancel" variant="ghost" onPress={onClose} disabled={saving} />
      </div>
    </form>
  );
}
