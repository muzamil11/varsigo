import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.110.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    console.error(`Missing ${name}`);
    throw new Error('This feature isn’t set up yet.');
  }
  return value;
}

async function verifiedUid(authHeader: string | null): Promise<string> {
  const token = authHeader?.replace(/^Bearer\s+/i, '');
  if (!token) throw new Error('Missing Firebase token.');
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${requiredEnv('FIREBASE_API_KEY')}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    },
  );
  const uid = (await response.json())?.users?.[0]?.localId;
  if (!response.ok || !uid) throw new Error('Invalid Firebase token.');
  return uid;
}

/** Errors thrown by this file carry a message meant for the person using the
 *  app. Anything from the database is logged and replaced with a general one. */
function errorResponse(error: unknown): Response {
  const own = error instanceof Error && !('code' in error);
  if (!own) console.error(error);
  const message = own ? error.message : 'Something went wrong on our side. Please try again in a moment.';
  const status = !own ? 500 : /^(Missing|Invalid) Firebase token/.test(message) ? 401 : 400;
  return Response.json({ error: message }, { status, headers: corsHeaders });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const uid = await verifiedUid(req.headers.get('Authorization'));
    const { action, payload = {} } = await req.json();
    const supabase = createClient(
      requiredEnv('SUPABASE_URL'),
      requiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { persistSession: false } },
    );
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('firebase_uid', uid)
      .maybeSingle();
    if (userError) throw userError;
    // Every query below is limited to this id. Someone without a row has
    // never sent anything.
    const userId = user?.id ?? '00000000-0000-0000-0000-000000000000';

    if (action === 'list') {
      const own = async (table: string, columns: string, owner = 'user_id') => {
        const { data, error } = await supabase
          .from(table)
          .select(columns)
          .eq(owner, userId)
          .order('created_at', { ascending: false })
          .limit(100);
        if (error) throw error;
        return data ?? [];
      };
      const [papers, reviews, questions, links, teachers, lostFound] = await Promise.all([
        own('uploads', 'id, title, subject, folder_id, approved, created_at'),
        own('reviews', 'id, comment, teacher_id, approved, created_at, teachers(name)'),
        own('questions', 'id, title, status, created_at'),
        own('important_links', 'id, title, approved, created_at'),
        own('teacher_suggestions', 'id, name, approved, created_at', 'suggested_by'),
        own('lost_found_items', 'id, item_name, kind, status, created_at'),
      ]);
      return Response.json(
        { data: { papers, reviews, questions, links, teachers, lostFound } },
        { headers: corsHeaders },
      );
    }

    if (action === 'closeLostFoundItem') {
      const { data, error } = await supabase
        .from('lost_found_items')
        .update({ status: 'resolved' })
        .eq('id', payload.itemId)
        .eq('user_id', userId)
        .in('status', ['pending', 'approved'])
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('This post is already closed.');
      return Response.json({ data: null }, { headers: corsHeaders });
    }

    throw new Error(`Unknown submissions action: ${action}`);
  } catch (error) {
    return errorResponse(error);
  }
});
