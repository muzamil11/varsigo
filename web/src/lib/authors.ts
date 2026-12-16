import { isAdminEmail } from './admin';
import { supabase } from './supabase';

let adminId: Promise<string | null> | null = null;

/** The admin's user id, so public lists can label their posts "Admin" without
 *  downloading anyone's email address. */
function getAdminUserId(): Promise<string | null> {
  const email = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !isAdminEmail(email)) return Promise.resolve(null);
  adminId ??= (async () => {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .ilike('email', email.replace(/([\\%_])/g, '\\$1'))
      .limit(1);
    if (error) adminId = null;
    return (data?.[0] as { id: string } | undefined)?.id ?? null;
  })();
  return adminId;
}

interface AuthorFilter {
  column: string;
  value: string | boolean;
}

/** Names for posts that were not made anonymously, keyed by post id. Anonymous
 *  posts are never requested, so their author does not reach the browser. */
export async function fetchPublicAuthors(
  table: 'reviews' | 'questions' | 'answers',
  filters: AuthorFilter[],
): Promise<Map<string, string>> {
  let query = supabase.from(table).select('id, user_id, users(name)').eq('is_anonymous', false);
  for (const { column, value } of filters) query = query.eq(column, value);

  const [{ data, error }, admin] = await Promise.all([query, getAdminUserId()]);
  if (error) throw error;

  const rows = (data ?? []) as unknown as {
    id: string;
    user_id: string | null;
    users: { name: string | null } | null;
  }[];
  return new Map(
    rows.map((row) => [
      row.id,
      admin && row.user_id === admin ? 'Admin' : row.users?.name || 'NED student',
    ]),
  );
}

export async function uploaderLabel(): Promise<
  (userId: string | null, name: string | null | undefined) => string
> {
  const admin = await getAdminUserId();
  return (userId, name) => (admin && userId === admin ? 'Admin' : name || 'NED student');
}
