import { callEdgeFunction } from '@/lib/edgeFunction';
import { formatDate } from '@/lib/format';

const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/my-submissions`;

type Row<T> = T & { id: string; created_at: string };

interface RawSubmissions {
  papers: Row<{ title: string; subject: string | null; folder_id: string | null; approved: boolean }>[];
  reviews: Row<{
    comment: string | null;
    teacher_id: string;
    approved: boolean;
    teachers: { name: string } | null;
  }>[];
  questions: Row<{ title: string; status: string }>[];
  links: Row<{ title: string; approved: boolean }>[];
  teachers: Row<{ name: string; approved: boolean }>[];
  lostFound: Row<{ item_name: string; kind: 'lost' | 'found'; status: string }>[];
}

export type SubmissionStatus = 'waiting' | 'live' | 'closed' | 'declined' | 'hidden';

export interface Submission {
  id: string;
  kind: string;
  title: string;
  detail?: string;
  status: SubmissionStatus;
  date: string;
  /** Where it can be seen, once it is live. */
  href?: string;
  /** Set on an open Lost & Found post, which its author can close. */
  closable?: 'lost' | 'found';
}

const LOST_FOUND_STATUS: Record<string, SubmissionStatus> = {
  pending: 'waiting',
  approved: 'live',
  resolved: 'closed',
  rejected: 'declined',
};

/** Everything the signed-in student has sent, newest first. */
export async function fetchMySubmissions(): Promise<Submission[]> {
  const raw = await callEdgeFunction<RawSubmissions>(url, 'list', {});
  const review = (approved: boolean): SubmissionStatus => (approved ? 'live' : 'waiting');

  const all: (Omit<Submission, 'date'> & { at: string })[] = [
    ...raw.papers.map((row) => ({
      id: row.id,
      at: row.created_at,
      kind: 'Paper',
      title: row.title,
      detail: row.subject ?? undefined,
      status: review(row.approved),
      href: row.folder_id ? `/papers/folder/${row.folder_id}` : '/papers',
    })),
    ...raw.reviews.map((row) => ({
      id: row.id,
      at: row.created_at,
      kind: 'Review',
      title: row.teachers?.name ?? 'Teacher review',
      detail: row.comment ?? undefined,
      status: review(row.approved),
      href: `/teachers/${row.teacher_id}`,
    })),
    ...raw.questions.map((row) => ({
      id: row.id,
      at: row.created_at,
      kind: 'Question',
      title: row.title,
      status: row.status === 'active' ? ('live' as const) : ('hidden' as const),
      href: `/questions/${row.id}`,
    })),
    ...raw.links.map((row) => ({
      id: row.id,
      at: row.created_at,
      kind: 'Link',
      title: row.title,
      status: review(row.approved),
      href: '/links',
    })),
    ...raw.teachers.map((row) => ({
      id: row.id,
      at: row.created_at,
      kind: 'Teacher suggestion',
      title: row.name,
      status: review(row.approved),
    })),
    ...raw.lostFound.map((row) => {
      const status = LOST_FOUND_STATUS[row.status] ?? 'hidden';
      return {
        id: row.id,
        at: row.created_at,
        kind: row.kind === 'lost' ? 'Lost item' : 'Found item',
        title: row.item_name,
        status,
        href: '/lost-found',
        closable: status === 'live' || status === 'waiting' ? row.kind : undefined,
      };
    }),
  ];

  return all
    .sort((a, b) => b.at.localeCompare(a.at))
    .map(({ at, href, ...item }) => ({
      ...item,
      date: formatDate(at),
      href: item.status === 'live' ? href : undefined,
    }));
}

export async function closeLostFoundItem(itemId: string): Promise<void> {
  await callEdgeFunction(url, 'closeLostFoundItem', { itemId });
}
