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

async function getVerifiedUid(authHeader: string | null): Promise<string> {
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

  const data = await response.json();
  const uid = data?.users?.[0]?.localId;
  if (!response.ok || !uid) {
    throw new Error('Invalid Firebase token.');
  }
  return uid;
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
    const uid = await getVerifiedUid(req.headers.get('Authorization'));
    const supabase = createClient(
      requiredEnv('SUPABASE_URL'),
      requiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { persistSession: false } },
    );

    const { error } = await supabase.from('users').delete().eq('firebase_uid', uid);
    if (error) throw error;

    return Response.json({ data: null }, { headers: corsHeaders });
  } catch (error) {
    return errorResponse(error);
  }
});
