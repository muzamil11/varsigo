import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.110.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function sanitizeText(input: unknown): string {
  return String(input ?? '').trim().replace(/<[^>]*>/g, '');
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    console.error(`Missing ${name}`);
    throw new Error('This feature isn’t set up yet.');
  }
  return value;
}

function normalizeEmail(email: unknown): string {
  return String(email ?? '').trim().toLowerCase();
}

async function verifyAdminEmail(authHeader: string | null): Promise<void> {
  const token = authHeader?.replace(/^Bearer\s+/i, '');
  if (!token) throw new Error('Missing Firebase token.');

  const firebaseApiKey = requiredEnv('FIREBASE_API_KEY');
  const adminEmail = requiredEnv('ADMIN_EMAIL');
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    },
  );

  const data = await response.json();
  const email = data?.users?.[0]?.email;
  if (!response.ok || !email) throw new Error('Invalid Firebase token.');
  if (normalizeEmail(email) !== normalizeEmail(adminEmail)) {
    throw new Error('Not authorized.');
  }
}

/** Deletes a paper and its files. The bucket is public, so a file left behind
 *  would still open for anyone who has its address. */
async function deleteUpload(
  supabase: SupabaseClient,
  uploadId: string,
): Promise<{ error: { message: string } | null }> {
  const { data, error: readError } = await supabase
    .from('uploads')
    .select('file_url, file_urls')
    .eq('id', uploadId)
    .maybeSingle();
  if (readError) return { error: readError };

  const { error } = await supabase.from('uploads').delete().eq('id', uploadId);
  if (error || !data) return { error };

  const bucketUrl = `${requiredEnv('SUPABASE_URL')}/storage/v1/object/public/papers/`;
  const urls = new Set<string>([data.file_url, ...(data.file_urls ?? [])].filter(Boolean));
  const paths = [...urls]
    .filter((url) => url.startsWith(bucketUrl))
    .map((url) => decodeURIComponent(url.slice(bucketUrl.length)));
  if (paths.length > 0) {
    const removed = await supabase.storage.from('papers').remove(paths);
    if (removed.error) console.error('Could not remove files', paths, removed.error);
  }
  return { error: null };
}

const SETTINGS_COLUMNS = [
  'reviews_require_approval',
  'uploads_require_approval',
  'teacher_suggestions_require_approval',
  'important_links_require_approval',
];

function webUrl(input: unknown): string {
  try {
    const url = new URL(String(input ?? '').trim());
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    // Falls through to the message below.
  }
  throw new Error('Enter a valid web address.');
}

/** Errors thrown by this file carry a message meant for the person using the
 *  app. Anything from the database is logged and replaced with a general one. */
function errorResponse(error: unknown): Response {
  const own = error instanceof Error && !('code' in error);
  if (!own) console.error(error);
  const message = own ? error.message : 'Something went wrong on our side. Please try again in a moment.';
  let status = own ? 400 : 500;
  if (/^(Missing|Invalid) Firebase token/.test(message)) status = 401;
  if (message === 'Not authorized.') status = 403;
  return Response.json({ error: message }, { status, headers: corsHeaders });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    await verifyAdminEmail(req.headers.get('Authorization'));

    const { action, payload = {} } = await req.json();
    const supabase = createClient(
      requiredEnv('SUPABASE_URL'),
      requiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { persistSession: false } },
    );

    let error: { message: string } | null = null;

    switch (action) {
      // Who sent the items waiting for a decision. Anonymous reviews are left
      // out, so they stay anonymous in the admin panel too.
      case 'listSubmitters': {
        const queries: Record<string, () => PromiseLike<{ data: unknown; error: unknown }>> = {
          reviews: () =>
            supabase
              .from('reviews')
              .select('id, users(name, email)')
              .eq('is_anonymous', false)
              .or('approved.eq.false,reported.eq.true'),
          teacher_suggestions: () =>
            supabase.from('teacher_suggestions').select('id, users(name, email)').eq('approved', false),
          important_links: () =>
            supabase.from('important_links').select('id, users(name, email)').eq('approved', false),
        };
        const query = Object.hasOwn(queries, payload.table) ? queries[payload.table] : null;
        if (!query) throw new Error('Unknown list.');
        const { data, error: listError } = await query();
        if (listError) throw listError;
        const rows = (data ?? []) as {
          id: string;
          users: { name: string | null; email: string | null } | null;
        }[];
        return Response.json(
          {
            data: rows.map((row) => ({
              id: row.id,
              name: row.users?.name ?? null,
              email: row.users?.email ?? null,
            })),
          },
          { headers: corsHeaders },
        );
      }
      case 'approveReview':
        ({ error } = await supabase
          .from('reviews')
          // Also settles any reports: an admin has now looked at it.
          .update({ approved: true, reported: false, reported_count: 0, moderation_priority: 0 })
          .eq('id', payload.reviewId));
        break;
      case 'rejectReview':
        ({ error } = await supabase.from('reviews').delete().eq('id', payload.reviewId));
        break;
      case 'approveUpload':
        ({ error } = await supabase
          .from('uploads')
          .update({ approved: true })
          .eq('id', payload.uploadId));
        break;
      case 'rejectUpload':
        ({ error } = await deleteUpload(supabase, String(payload.uploadId)));
        break;
      case 'updateUpload':
        ({ error } = await supabase
          .from('uploads')
          .update({
            title: sanitizeText(payload.title),
            subject: sanitizeText(payload.subject),
            department_id: payload.departmentId ?? null,
            year: payload.year ?? null,
            type: payload.kind,
            folder_id: payload.folderId ?? null,
          })
          .eq('id', payload.uploadId));
        break;
      case 'addPaperFolder':
        ({ error } = await supabase.from('paper_folders').insert({
          name: sanitizeText(payload.name),
          university: 'NED',
        }));
        break;
      case 'deletePaperFolder':
        ({ error } = await supabase.from('paper_folders').delete().eq('id', payload.folderId));
        break;
      case 'listPendingLostFound': {
        const { data, error: listError } = await supabase
          .from('lost_found_items')
          .select(
            'id, kind, item_name, description, university, campus, location, contact_name, whatsapp, email, photo_url, created_at',
          )
          .eq('status', 'pending')
          .eq('approved', false)
          .order('created_at', { ascending: false });
        if (listError) throw listError;
        return Response.json({ data: data ?? [] }, { headers: corsHeaders });
      }
      case 'approveLostFoundItem':
        ({ error } = await supabase
          .from('lost_found_items')
          .update({ approved: true, status: 'approved', approved_at: new Date().toISOString() })
          .eq('id', payload.itemId));
        break;
      case 'rejectLostFoundItem':
        ({ error } = await supabase
          .from('lost_found_items')
          .update({ approved: false, status: 'rejected' })
          .eq('id', payload.itemId));
        break;
      case 'addDepartment':
        ({ error } = await supabase.from('departments').insert({
          name: sanitizeText(payload.name),
          university: 'NED',
        }));
        break;
      case 'deleteDepartment':
        ({ error } = await supabase.from('departments').delete().eq('id', payload.departmentId));
        break;
      case 'addTeacher': {
        const insert = await supabase
          .from('teachers')
          .insert({
            name: sanitizeText(payload.name),
            department_id: payload.departmentId,
            university: 'NED',
            verification_status: 'admin_verified',
            verified_at: new Date().toISOString(),
          })
          .select('id')
          .single();
        if (insert.error) throw insert.error;

        const courseIds = Array.isArray(payload.courseIds) ? payload.courseIds : [];
        if (courseIds.length > 0) {
          ({ error } = await supabase.from('teacher_courses').insert(
            courseIds.map((courseId: string) => ({
              teacher_id: insert.data.id,
              course_id: courseId,
            })),
          ));
        }
        break;
      }
      case 'deleteTeacher':
        ({ error } = await supabase.from('teachers').delete().eq('id', payload.teacherId));
        break;
      case 'addCourse':
        ({ error } = await supabase.from('courses').insert({
          name: sanitizeText(payload.name),
          code: payload.code ? sanitizeText(payload.code).toUpperCase() : null,
          department_id: payload.departmentId,
          university: 'NED',
        }));
        break;
      case 'deleteCourse':
        ({ error } = await supabase.from('courses').delete().eq('id', payload.courseId));
        break;
      case 'assignTeacherCourse':
        ({ error } = await supabase
          .from('teacher_courses')
          .upsert(
            { teacher_id: payload.teacherId, course_id: payload.courseId },
            { onConflict: 'teacher_id,course_id' },
          ));
        break;
      case 'approveTeacherSuggestion': {
        const suggestion = payload.suggestion;
        if (!suggestion?.departmentId) throw new Error('Suggestion has no department set.');

        const insert = await supabase.from('teachers').insert({
          name: sanitizeText(suggestion.name),
          department_id: suggestion.departmentId,
          university: 'NED',
          verification_status: 'suggestion_approved',
          verified_at: new Date().toISOString(),
        });
        if (insert.error) throw insert.error;

        ({ error } = await supabase
          .from('teacher_suggestions')
          .delete()
          .eq('id', suggestion.id));
        break;
      }
      case 'rejectTeacherSuggestion':
        ({ error } = await supabase
          .from('teacher_suggestions')
          .delete()
          .eq('id', payload.suggestionId));
        break;
      case 'dismissCommunityReport': {
        const report = payload.report;
        const table = report?.kind === 'question' ? 'questions' : 'answers';
        ({ error } = await supabase
          .from(table)
          .update({ reported: false, reported_count: 0, moderation_priority: 0 })
          .eq('id', report?.id));
        break;
      }
      case 'hideCommunityItem': {
        const report = payload.report;
        const table = report?.kind === 'question' ? 'questions' : 'answers';
        ({ error } = await supabase.from(table).update({ status: 'hidden' }).eq('id', report?.id));
        break;
      }
      case 'addLink': {
        const title = sanitizeText(payload.title);
        if (!title) throw new Error('Title is required.');
        ({ error } = await supabase.from('important_links').insert({
          title,
          subtitle: sanitizeText(payload.subtitle) || null,
          url: webUrl(payload.url),
          folder_id: payload.folderId ?? null,
          approved: true,
        }));
        break;
      }
      case 'approveLink':
        ({ error } = await supabase
          .from('important_links')
          .update({ approved: true })
          .eq('id', payload.linkId));
        break;
      case 'setLinkFolder':
        ({ error } = await supabase
          .from('important_links')
          .update({ folder_id: payload.folderId ?? null })
          .eq('id', payload.linkId));
        break;
      case 'deleteLink':
        ({ error } = await supabase.from('important_links').delete().eq('id', payload.linkId));
        break;
      case 'updateModerationSettings': {
        const changes = Object.fromEntries(
          Object.entries(payload.settings ?? {}).filter(
            ([column, value]) => SETTINGS_COLUMNS.includes(column) && typeof value === 'boolean',
          ),
        );
        if (Object.keys(changes).length === 0) throw new Error('No settings to change.');
        ({ error } = await supabase.from('moderation_settings').update(changes).eq('id', true));
        break;
      }
      default:
        throw new Error(`Unknown admin action: ${action}`);
    }

    if (error) throw error;
    return Response.json({ data: null }, { headers: corsHeaders });
  } catch (error) {
    return errorResponse(error);
  }
});
