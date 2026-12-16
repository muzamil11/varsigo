import { isAdminEmail } from '@/lib/admin';
import { callAdminFunction, isAdminFunctionConfigured } from '@/lib/adminFunction';
import { callCommunityFunction, isCommunityFunctionConfigured } from '@/lib/communityFunction';
import { isUnknownActionError } from '@/lib/edgeFunction';
import { formatDate } from '@/lib/format';
import { fetchSubmitters } from '@/lib/authors';
import { sanitizeText } from '@/lib/sanitize';
import { supabase, toFriendlyError } from '@/lib/supabase';
import { fetchModerationSettings } from '@/features/settings/api';
import type { ImportantLink, PendingImportantLink } from './data';

/** Re-checks the caller's email against NEXT_PUBLIC_ADMIN_EMAIL before
 *  touching the database — see src/lib/admin.ts for why this is a
 *  client-side gate, not a real security boundary (same pattern as every
 *  other admin-only call in src/features/admin/api.ts). */
function assertAdmin(email: string | null | undefined) {
  if (!isAdminEmail(email)) {
    throw new Error('Not authorized: admin access only.');
  }
}

/** Writes through admin-action, which checks the admin's Firebase token. Falls
 *  back to the direct write only while the deployed function predates these
 *  actions. */
async function adminWrite(
  adminEmail: string,
  action: string,
  payload: Record<string, unknown>,
  direct: () => PromiseLike<{ error: unknown }>,
): Promise<void> {
  assertAdmin(adminEmail);
  if (isAdminFunctionConfigured()) {
    try {
      await callAdminFunction<void>(action, payload);
      return;
    } catch (error) {
      if (!isUnknownActionError(error)) throw error;
    }
  }
  const { error } = await direct();
  if (error) throw new Error(toFriendlyError(error));
}

function assertValidUrl(url: string) {
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('Link must start with http:// or https://');
  }
}

/** Approved, general (non-folder) links only — what Home and the "Important
 *  Links" page show. Folder-scoped links are fetched separately via
 *  fetchFolderLinks and shown on that subject's Papers folder page instead. */
export async function fetchImportantLinks(): Promise<ImportantLink[]> {
  try {
    const { data, error } = await supabase
      .from('important_links')
      .select('id, title, subtitle, url')
      .eq('approved', true)
      .is('folder_id', null)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as ImportantLink[];
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

/** Approved links scoped to one subject folder — shown on that folder's
 *  Papers page (e.g. a Drive link with lecture notes for that subject). */
export async function fetchFolderLinks(folderId: string): Promise<ImportantLink[]> {
  try {
    const { data, error } = await supabase
      .from('important_links')
      .select('id, title, subtitle, url')
      .eq('approved', true)
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as ImportantLink[];
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

/** All approved links regardless of folder — used by the admin Links panel
 *  so admin can see/manage both general and folder-scoped links in one
 *  place (fetchImportantLinks itself stays general-only for Home). */
export async function fetchAllImportantLinks(adminEmail: string): Promise<ImportantLink[]> {
  assertAdmin(adminEmail);
  try {
    const { data, error } = await supabase
      .from('important_links')
      .select('id, title, subtitle, url, folder_id')
      .eq('approved', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return ((data ?? []) as unknown as (ImportantLink & { folder_id: string | null })[]).map((row) => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      url: row.url,
      folderId: row.folder_id,
    }));
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

export interface AddImportantLinkInput {
  adminEmail: string;
  title: string;
  url: string;
  subtitle?: string;
  folderId?: string | null;
}

/** Admin adding a link directly — goes live immediately, no approval step. */
export async function addImportantLink(input: AddImportantLinkInput): Promise<void> {
  const url = input.url.trim();
  assertValidUrl(url);
  const title = sanitizeText(input.title);
  const subtitle = input.subtitle?.trim() ? sanitizeText(input.subtitle) : null;
  const folderId = input.folderId ?? null;
  await adminWrite(input.adminEmail, 'addLink', { title, subtitle, url, folderId }, () =>
    supabase
      .from('important_links')
      .insert({ title, subtitle, url, folder_id: folderId, approved: true }),
  );
}

export interface SuggestImportantLinkInput {
  userId: string;
  title: string;
  url: string;
  subtitle?: string;
  folderId?: string | null;
}

/** Sends a student's link for review. Resolves to whether it was published
 *  straight away, which depends on the moderation settings. */
export async function suggestImportantLink(
  input: SuggestImportantLinkInput,
): Promise<{ published: boolean }> {
  const url = input.url.trim();
  assertValidUrl(url);
  if (isCommunityFunctionConfigured()) {
    try {
      return await callCommunityFunction<{ published: boolean }>('submitLink', {
        title: input.title,
        subtitle: input.subtitle ?? null,
        url,
        folderId: input.folderId ?? null,
      });
    } catch (error) {
      // An Edge Function deployed before this action existed.
      if (!isUnknownActionError(error)) throw error;
    }
  }
  try {
    const { importantLinksRequireApproval } = await fetchModerationSettings();
    const { error } = await supabase.from('important_links').insert({
      title: sanitizeText(input.title),
      subtitle: input.subtitle?.trim() ? sanitizeText(input.subtitle) : null,
      url,
      user_id: input.userId,
      folder_id: input.folderId ?? null,
      approved: !importantLinksRequireApproval,
    });
    if (error) throw error;
    return { published: !importantLinksRequireApproval };
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

interface RawPendingLinkRow {
  id: string;
  title: string;
  subtitle: string | null;
  url: string;
  folder_id: string | null;
  created_at: string;
}

export async function fetchPendingImportantLinks(adminEmail: string): Promise<PendingImportantLink[]> {
  assertAdmin(adminEmail);
  try {
    const [{ data, error }, submitters] = await Promise.all([
      supabase
        .from('important_links')
        .select('id, title, subtitle, url, folder_id, created_at')
        .eq('approved', false)
        .order('created_at', { ascending: true }),
      fetchSubmitters('important_links'),
    ]);
    if (error) throw error;
    return ((data ?? []) as unknown as RawPendingLinkRow[]).map((row) => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      url: row.url,
      folderId: row.folder_id,
      submittedBy: submitters.get(row.id)?.name || submitters.get(row.id)?.email || 'Unknown',
      createdAt: formatDate(row.created_at),
    }));
  } catch (error) {
    throw new Error(toFriendlyError(error));
  }
}

export async function approveImportantLink(adminEmail: string, linkId: string): Promise<void> {
  await adminWrite(adminEmail, 'approveLink', { linkId }, () =>
    supabase.from('important_links').update({ approved: true }).eq('id', linkId),
  );
}

/** Moves a link to a subject's page, or back to Useful links with null. */
export async function updateImportantLinkFolder(
  adminEmail: string,
  linkId: string,
  folderId: string | null,
): Promise<void> {
  await adminWrite(adminEmail, 'setLinkFolder', { linkId, folderId }, () =>
    supabase.from('important_links').update({ folder_id: folderId }).eq('id', linkId),
  );
}

/** Rejects a suggestion, or removes a published link. */
export async function deleteImportantLink(adminEmail: string, linkId: string): Promise<void> {
  await adminWrite(adminEmail, 'deleteLink', { linkId }, () =>
    supabase.from('important_links').delete().eq('id', linkId),
  );
}
