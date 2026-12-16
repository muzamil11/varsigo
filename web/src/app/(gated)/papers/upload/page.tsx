'use client';

import { ArrowUp, CheckCircle2, ImagePlus, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import {
  BackLink,
  Button,
  ButtonLink,
  ChoiceGroup,
  Combobox,
  ErrorNotice,
  Field,
  focusFirstError,
  INPUT_CLASS,
  PageHeader,
  PageShell,
  Screen,
  StateMessage,
} from '@/components';
import { fetchDepartments } from '@/features/departments/api';
import type { Department } from '@/features/departments/types';
import { suggestImportantLink } from '@/features/links/api';
import { fetchPaperFolders, MAX_IMAGE_PAGES, uploadPaper, validateUploadFiles } from '@/features/papers/api';
import { formatFileSize, uploadYears, type PaperFolder, type PaperKind } from '@/features/papers/data';
import { trackEvent } from '@/lib/analytics';
import { messageOf } from '@/lib/errors';
import { normalizeUrl } from '@/lib/url';
import { useUrlParam } from '@/lib/useUrlParam';
import { useAuthStore } from '@/store/authStore';

type Mode = 'photos' | 'link';
type Result = { mode: Mode; published: boolean };

export default function UploadPaperPage() {
  const userId = useAuthStore((s) => s.user?.id);
  const formRef = useRef<HTMLFormElement>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [folders, setFolders] = useState<PaperFolder[]>([]);

  const [mode, setMode] = useState<Mode>('photos');
  const [files, setFiles] = useState<File[]>([]);
  const [link, setLink] = useState('');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<PaperKind>('past_paper');
  // Subject pages link here with theirs already chosen.
  const [folderId, setFolderId] = useUrlParam('folder');
  const [subject, setSubject] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [year, setYear] = useState('');

  const [checked, setChecked] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    fetchDepartments()
      .then(setDepartments)
      .catch(() => setDepartments([]));
    fetchPaperFolders()
      .then(setFolders)
      .catch(() => setFolders([]));
  }, []);

  const folder = folders.find((f) => f.id === folderId);
  const subjectName = folder?.name ?? subject.trim();
  const url = normalizeUrl(link);

  const addFiles = (picked: File[]) => {
    const next = [...files, ...picked];
    const problem = validateUploadFiles(next);
    setFilesError(problem);
    if (!problem) setFiles(next);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    setChecked(true);
    const problem = mode === 'photos' ? validateUploadFiles(files) : null;
    setFilesError(problem);
    if (problem || !title.trim() || !subjectName || (mode === 'link' && !url)) {
      focusFirstError(formRef.current);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'photos') {
        trackEvent('paper_upload_started', { kind });
        const { published } = await uploadPaper({
          userId,
          title: title.trim(),
          subject: subjectName,
          departmentId: departmentId || null,
          year: year ? Number(year) : null,
          kind,
          files,
          folderId: folder?.id ?? null,
        });
        trackEvent('paper_upload_completed', { kind });
        setResult({ mode, published });
      } else {
        const { published } = await suggestImportantLink({
          userId,
          title: title.trim(),
          url: url!,
          subtitle: subjectName,
          folderId: folder?.id ?? null,
        });
        setResult({ mode, published });
      }
      window.scrollTo(0, 0);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  };

  const another = () => {
    setFiles([]);
    setLink('');
    setTitle('');
    setChecked(false);
    setResult(null);
  };

  if (result) {
    return (
      <Screen>
        <StateMessage
          icon={CheckCircle2}
          as="h1"
          title={result.mode === 'photos' ? 'Thanks, your paper is uploaded' : 'Thanks, your link is sent'}
          subtitle={
            result.published
              ? 'It’s published. It can take a few minutes to show for everyone.'
              : 'An admin will check it before other students can see it.'
          }
        >
          <Button label="Share another" onPress={another} />
          <ButtonLink href="/papers" label="Back to papers" variant="ghost" />
        </StateMessage>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageShell narrow>
        <BackLink href="/papers" label="All papers" />
        <PageHeader
          title="Upload a paper or notes"
          description="Anyone can view it once published, with your display name. Cover roll numbers and names first."
        />
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-6">
          <ChoiceGroup
            label="What are you sharing?"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'photos', label: 'Photos or scans', detail: 'JPG or PNG, one per page' },
              { value: 'link', label: 'A link', detail: 'For PDFs, share them on Google Drive' },
            ]}
          />

          {mode === 'photos' ? (
            <div>
              <Field
                label="Pages"
                hint={`Up to ${MAX_IMAGE_PAGES} pages, 8 MB each, shown in this order.`}
                error={filesError}
              >
                {(props) => (
                  <label
                    htmlFor={props.id}
                    className="relative flex min-h-24 cursor-pointer items-center justify-center gap-3 rounded-control border border-dashed border-control bg-card px-4 font-semibold text-foreground hover:bg-inset has-focus-visible:outline-2 has-focus-visible:outline-link"
                  >
                    <ImagePlus size={21} className="text-link" aria-hidden />
                    {files.length > 0 ? 'Add more pages' : 'Choose photos'}
                    <input
                      {...props}
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png"
                      className="sr-only"
                      onChange={(e) => {
                        addFiles(Array.from(e.target.files ?? []));
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </Field>
              {files.length > 0 && (
                <ol className="mt-3 divide-y divide-line rounded-control border border-line bg-card">
                  {files.map((file, index) => (
                    <li key={`${file.name}-${index}`} className="flex items-center gap-2 px-3.5 py-1.5 text-sm">
                      <span className="min-w-0 flex-1 truncate text-foreground">
                        <span className="font-semibold">Page {index + 1}</span> · {file.name}
                      </span>
                      <span className="shrink-0 text-muted">{formatFileSize(file.size)}</span>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                          setFiles((list) => {
                            const next = [...list];
                            [next[index - 1], next[index]] = [next[index], next[index - 1]];
                            return next;
                          })
                        }
                        aria-label={`Move page ${index + 1} up`}
                        className="flex h-10 w-9 items-center justify-center rounded-control text-muted hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp size={16} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFiles((list) => list.filter((_, i) => i !== index))}
                        aria-label={`Remove page ${index + 1}`}
                        className="flex h-10 w-9 items-center justify-center rounded-control text-muted hover:text-danger"
                      >
                        <X size={17} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ) : (
            <Field
              label="Web address"
              hint="Set it to “Anyone with the link” so other students can open it."
              error={checked && !url ? 'Enter a full web address, such as https://drive.google.com/…' : null}
              required
            >
              {(props) => (
                <input
                  {...props}
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://"
                  className={INPUT_CLASS}
                />
              )}
            </Field>
          )}

          <Field
            label="Title"
            hint="Include the course, exam and year so it’s easy to find."
            error={checked && !title.trim() ? 'Give it a title.' : null}
            required
          >
            {(props) => (
              <input
                {...props}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Data Structures final 2025"
                className={INPUT_CLASS}
              />
            )}
          </Field>

          <Field
            label="Subject"
            error={checked && !subjectName && folders.length === 0 ? 'Enter the subject.' : null}
          >
            {(props) =>
              folders.length === 0 ? (
                <input
                  {...props}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className={INPUT_CLASS}
                />
              ) : (
                <Combobox
                  {...props}
                  value={folder?.id ?? ''}
                  onChange={setFolderId}
                  options={[
                    { value: '', label: 'Not listed, I’ll type it' },
                    ...folders.map((f) => ({ value: f.id, label: f.name })),
                  ]}
                />
              )
            }
          </Field>
          {folders.length > 0 && !folder && (
            <Field
              label="Subject name"
              error={checked && !subjectName ? 'Enter the subject.' : null}
              required
            >
              {(props) => (
                <input
                  {...props}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="CT-577 Advanced Theory of Automata"
                  className={INPUT_CLASS}
                />
              )}
            </Field>
          )}

          {mode === 'photos' && (
            <>
              <ChoiceGroup
                label="Type"
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'past_paper', label: 'Past paper' },
                  { value: 'notes', label: 'Notes' },
                ]}
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Department" optional>
                  {(props) => (
                    <Combobox
                      {...props}
                      value={departmentId}
                      onChange={setDepartmentId}
                      options={[
                        { value: '', label: 'Any, or not sure' },
                        ...departments.map((d) => ({ value: d.id, label: d.name })),
                      ]}
                    />
                  )}
                </Field>
                <Field label="Year" optional>
                  {(props) => (
                    <Combobox
                      {...props}
                      value={year}
                      onChange={setYear}
                      options={[
                        { value: '', label: 'Not sure' },
                        ...uploadYears().map((y) => ({ value: String(y), label: String(y) })),
                      ]}
                    />
                  )}
                </Field>
              </div>
            </>
          )}

          <ErrorNotice message={error} />
          <Button
            type="submit"
            label={mode === 'photos' ? 'Upload' : 'Send link'}
            loading={submitting}
          />
        </form>
      </PageShell>
    </Screen>
  );
}
