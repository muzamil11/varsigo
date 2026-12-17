import { formatDate } from '@/lib/format';
import { fetchPublicAuthors } from '@/lib/authors';
import { callCommunityFunction, isCommunityFunctionConfigured } from '@/lib/communityFunction';
import { sanitizeText } from '@/lib/sanitize';
import { PAPERS_BUCKET, supabase, toFriendlyError } from '@/lib/supabase';
import { fetchModerationSettings } from '@/features/settings/api';
import type { Paper, PaperFolder, PaperKind } from './data';

interface RawUploadRow {
  id: string;
  title: string;
  subject: string;
  year: number | null;
  type: PaperKind;
  file_url: string;
  file_urls: string[] | null;
  created_at: string;
  folder_id: string | null;
  departments: { name: string } | null;
  paper_folders: { name: string } | null;
}

interface SignedUploadSlot {
  path: string;
  token: string;
  publicUrl: string;
}

export interface PaperFilters {
  id?: string;
  departmentId?: string;
  year?: number;
  kind?: PaperKind;
  folderId?: string;
}

export async function fetchPaperFolders(): Promise<PaperFolder[]> {
  try {
    const { data, error } = await supabase.from('paper_folders').select('id, name').order('name');
    if (error) throw error;
    return (data ?? []) as PaperFolder[];
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

export async function fetchPapers(filters: PaperFilters = {}): Promise<Paper[]> {
  try {
    let query = supabase
      .from('uploads')
      .select(
        'id, title, subject, year, type, file_url, file_urls, created_at, folder_id, departments(name), paper_folders(name)',
      )
      .eq('approved', true)
      .order('created_at', { ascending: false });

    if (filters.id) query = query.eq('id', filters.id);
    if (filters.departmentId) query = query.eq('department_id', filters.departmentId);
    if (filters.year) query = query.eq('year', filters.year);
    if (filters.kind) query = query.eq('type', filters.kind);
    if (filters.folderId) query = query.eq('folder_id', filters.folderId);

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as unknown as RawUploadRow[];
    const [questionCounts, authors] = await Promise.all([
      fetchQuestionCounts(),
      fetchPublicAuthors(
        'uploads',
        rows.map((u) => u.id),
      ),
    ]);

    return rows.map((u) => ({
      id: u.id,
      title: u.title,
      subject: u.subject,
      department: u.departments?.name ?? null,
      year: u.year,
      kind: u.type,
      fileUrl: u.file_url,
      fileUrls: u.file_urls?.length ? u.file_urls : [u.file_url],
      uploaderName: authors.get(u.id) ?? 'NED student',
      createdAt: formatDate(u.created_at),
      questionCount: questionCounts.get(u.id) ?? 0,
      folderId: u.folder_id,
      folderName: u.paper_folders?.name ?? null,
    }));
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** One published paper, or null if there is no such paper. */
export async function fetchPaperById(id: string): Promise<Paper | null> {
  if (!UUID.test(id)) return null;
  return (await fetchPapers({ id }))[0] ?? null;
}

/** How many open questions link to each paper. Extra detail only, so a failure
 *  here never hides the papers themselves. */
async function fetchQuestionCounts(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const { data, error } = await supabase
    .from('questions')
    .select('paper_id')
    .eq('status', 'active')
    .not('paper_id', 'is', null);
  if (error) return counts;

  for (const { paper_id } of (data ?? []) as { paper_id: string }[]) {
    counts.set(paper_id, (counts.get(paper_id) ?? 0) + 1);
  }
  return counts;
}

export interface UploadPaperInput {
  userId: string;
  title: string;
  subject: string;
  departmentId: string | null;
  year: number | null;
  kind: PaperKind;
  files: File[];
  folderId?: string | null;
}

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_UPLOAD_TOTAL_BYTES = 30 * 1024 * 1024;
export const MAX_IMAGE_PAGES = 10;

async function removeUploadedFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  if (isCommunityFunctionConfigured()) {
    try {
      await callCommunityFunction<void>('deletePaperUploadFiles', { paths });
      return;
    } catch (error) {
      console.warn(
        '[papers] signed upload cleanup failed after upload error',
        error instanceof Error ? error.message : String(error),
      );
      return;
    }
  }

  const { error } = await supabase.storage.from(PAPERS_BUCKET).remove(paths);
  if (error) {
    console.warn('[papers] cleanup failed after upload error', error.message);
  }
}

function safeFileName(name: string): string {
  return name.replace(/[^\w.-]+/g, '_');
}

async function createSignedUploadSlots(files: File[]): Promise<SignedUploadSlot[]> {
  const result = await callCommunityFunction<{ uploads: SignedUploadSlot[] }>(
    'createPaperUploadUrls',
    {
      files: files.map((file) => ({
        name: file.name,
        contentType: contentTypeForFile(file.name) ?? 'application/octet-stream',
        size: file.size,
      })),
    },
  );
  return result.uploads;
}

/** Maps a file's own extension to the content-type we'll actually store it
 *  as — never trust the browser-supplied `file.type` for this. `file.type`
 *  reflects what the browser *guessed* (or what a hand-constructed File
 *  object claims), not what the bytes are; it's trivial to pick an
 *  arbitrary file (rename it, or drag-and-drop past the `accept` picker
 *  hint, which is UI-only and not enforced) and have it upload with
 *  whatever type the browser reports. Keying off the extension against a
 *  fixed allow-list is just as spoofable in theory but means uploads are
 *  gated on something validateUploadFiles below can check *and* reject,
 *  instead of blindly trusting file.type end to end. */
const EXTENSION_CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

function contentTypeForFile(fileName: string): string | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  return ext ? (EXTENSION_CONTENT_TYPES[ext] ?? null) : null;
}

/** Validates each file's type and size against the mobile app's same caps
 *  before attempting any upload — the browser gives us a File/Blob
 *  directly (no base64 round-trip needed here, unlike React Native's
 *  fetch().blob() bug), so this is simpler than the mobile equivalent. */
export function validateUploadFiles(files: File[]): string | null {
  if (files.length === 0) return 'Choose at least one photo.';
  if (files.length > MAX_IMAGE_PAGES) return `You can upload up to ${MAX_IMAGE_PAGES} pages at once.`;

  let total = 0;
  for (const file of files) {
    if (!contentTypeForFile(file.name)) {
      return `"${file.name}" isn't a supported file type (JPG or PNG only).`;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return `"${file.name}" is too large (max ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))}MB).`;
    }
    total += file.size;
  }
  if (total > MAX_UPLOAD_TOTAL_BYTES) {
    return `Total upload size is too large (max ${Math.round(MAX_UPLOAD_TOTAL_BYTES / (1024 * 1024))}MB).`;
  }
  return null;
}

/** Uploads the files, then records the paper. Resolves to whether it was
 *  published straight away; normally it waits for an admin. */
export async function uploadPaper(input: UploadPaperInput): Promise<{ published: boolean }> {
  const uploadedPaths: string[] = [];
  try {
    const validationError = validateUploadFiles(input.files);
    if (validationError) throw new Error(validationError);

    const uploadedUrls: string[] = [];
    const signedUploads = isCommunityFunctionConfigured()
      ? await createSignedUploadSlots(input.files)
      : null;
    if (signedUploads && signedUploads.length !== input.files.length) {
      throw new Error('Could not prepare upload. Please try again.');
    }

    for (const [index, file] of input.files.entries()) {
      const uploadSlot = signedUploads?.[index] ?? null;
      const path = uploadSlot?.path ?? `${input.userId}/${Date.now()}-${index + 1}-${safeFileName(file.name)}`;
      // Already validated by validateUploadFiles above — contentTypeForFile
      // returning null here would mean that check was skipped or bypassed,
      // so fail closed rather than fall back to trusting file.type.
      const contentType = contentTypeForFile(file.name);
      if (!contentType) throw new Error(`"${file.name}" isn't a supported file type.`);
      const { error: uploadError } = uploadSlot
        ? await supabase.storage
            .from(PAPERS_BUCKET)
            .uploadToSignedUrl(path, uploadSlot.token, file, { contentType })
        : await supabase.storage.from(PAPERS_BUCKET).upload(path, file, { contentType });
      if (uploadError) throw uploadError;
      uploadedPaths.push(path);

      if (uploadSlot) {
        uploadedUrls.push(uploadSlot.publicUrl);
      } else {
        const { data: publicUrlData } = supabase.storage.from(PAPERS_BUCKET).getPublicUrl(path);
        uploadedUrls.push(publicUrlData.publicUrl);
      }
    }

    if (isCommunityFunctionConfigured()) {
      const result = await callCommunityFunction<{ published?: boolean } | null>('submitPaperUpload', {
        title: input.title,
        subject: input.subject,
        departmentId: input.departmentId,
        year: input.year,
        kind: input.kind,
        fileUrl: uploadedUrls[0],
        fileUrls: uploadedUrls,
        folderId: input.folderId ?? null,
      });
      return { published: result?.published ?? false };
    } else {
      const { uploadsRequireApproval } = await fetchModerationSettings();
      const { error: insertError } = await supabase.from('uploads').insert({
        user_id: input.userId,
        title: sanitizeText(input.title),
        subject: sanitizeText(input.subject),
        department_id: input.departmentId,
        year: input.year,
        type: input.kind,
        file_url: uploadedUrls[0],
        file_urls: uploadedUrls,
        folder_id: input.folderId ?? null,
        approved: !uploadsRequireApproval,
      });
      if (insertError) throw insertError;
      return { published: !uploadsRequireApproval };
    }
  } catch (error) {
    await removeUploadedFiles(uploadedPaths);
    throw new Error(toFriendlyError(error));
  }
}
