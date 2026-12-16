// Domain types shared by the Papers feature's pages and components. Real
// data comes from src/features/papers/api.ts (Supabase "uploads" table +
// "papers" storage bucket) — see supabase/schema.sql.

export type PaperKind = 'past_paper' | 'notes';

export interface Paper {
  id: string;
  title: string;
  subject: string;
  department: string | null;
  year: number | null;
  kind: PaperKind;
  fileUrl: string;
  fileUrls: string[];
  uploaderName: string;
  createdAt: string;
  questionCount: number;
  folderId: string | null;
  folderName: string | null;
}

/** An admin-curated folder for browsing papers by subject — see
 *  paper_folders in supabase/schema.sql. Assigned by an admin while
 *  reviewing an upload, not chosen by the student who uploaded it. */
export interface PaperFolder {
  id: string;
  name: string;
}

export const PAPER_KIND_LABELS: Record<PaperKind, string> = {
  past_paper: 'Past paper',
  notes: 'Notes',
};

/** Years offered on the upload form, newest first. */
export function uploadYears(now = new Date()): number[] {
  return Array.from({ length: 15 }, (_, i) => now.getFullYear() - i);
}

export function matchesPaper(
  paper: Pick<Paper, 'title' | 'subject' | 'department' | 'folderName' | 'year'>,
  query: string,
): boolean {
  const text = [paper.title, paper.subject, paper.department, paper.folderName, paper.year]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** Filename for a downloaded page: title, page number if there are several. */
export function downloadName(paper: Pick<Paper, 'title' | 'fileUrls'>, index: number): string {
  const url = paper.fileUrls[index];
  const ext = url.split('?')[0].split('.').pop() ?? 'pdf';
  return `${paper.title}${paper.fileUrls.length > 1 ? `-page-${index + 1}` : ''}.${ext}`;
}

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

/** The "uploads" table has no dedicated file-type column — the file's
 *  extension in its storage URL is the only signal available, so derive the
 *  icon/handling type from that instead of adding a migration for one flag. */
export function getPaperFileType(fileUrl: string): 'pdf' | 'image' {
  const ext = fileUrl.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  return IMAGE_EXTENSIONS.includes(ext) ? 'image' : 'pdf';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Supabase Storage public URLs are cross-origin from the web app, so the
 *  anchor `download` attribute is ignored by the browser and the file just
 *  opens in a new tab instead of saving. Appending `?download=<name>` makes
 *  Supabase itself send `Content-Disposition: attachment`, which works
 *  regardless of origin. */
export function buildDownloadUrl(fileUrl: string, filename: string): string {
  try {
    const url = new URL(fileUrl);
    url.searchParams.set('download', filename.replace(/[^\w.-]+/g, '_'));
    return url.toString();
  } catch {
    return fileUrl;
  }
}
