import { callAdminFunction } from './adminFunction';
import { callCommunityFunction } from './communityFunction';
import { supabase } from './supabase';

type PostTable = 'reviews' | 'questions' | 'answers' | 'uploads';

/** Names for published posts that were not made anonymously, keyed by post id.
 *  The database leaves anonymous posts out, so their authors never reach the
 *  browser. See supabase/author-names.sql. */
export async function fetchPublicAuthors(
  source: PostTable,
  ids: string[],
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase.rpc('public_author_names', { source, ids });
  if (error) throw error;
  return new Map(((data ?? []) as { id: string; name: string }[]).map((row) => [row.id, row.name]));
}

export interface MyActivity {
  questionVotes: Set<string>;
  questionReports: Set<string>;
  answerVotes: Set<string>;
  answerReports: Set<string>;
}

/** What the signed-in student has voted for or reported. Extra detail only, so
 *  a failure never hides the questions themselves. */
export async function fetchMyActivity(): Promise<MyActivity> {
  const mine = await callCommunityFunction<Record<keyof MyActivity, string[]>>('myActivity', {}).catch(
    () => null,
  );
  return {
    questionVotes: new Set(mine?.questionVotes),
    questionReports: new Set(mine?.questionReports),
    answerVotes: new Set(mine?.answerVotes),
    answerReports: new Set(mine?.answerReports),
  };
}

export interface Submitter {
  id: string;
  name: string | null;
  email: string | null;
}

/** Admin only: who sent the items waiting for a decision. A failure shows them
 *  as unknown rather than blocking the queue. */
export async function fetchSubmitters(
  table: 'reviews' | 'teacher_suggestions' | 'important_links',
): Promise<Map<string, Submitter>> {
  const rows = await callAdminFunction<Submitter[]>('listSubmitters', { table }).catch(() => []);
  return new Map(rows.map((row) => [row.id, row]));
}
