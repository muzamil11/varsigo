import { createClient } from '@supabase/supabase-js';

import { friendlyMessage } from './errors';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn(
    '[supabase] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are not set. ' +
      'Copy .env.local.example to .env.local and fill them in, then restart `npm run dev`.',
  );
}

// Auth is not used here — NEDHub authenticates via Firebase (Google
// Sign-In), not Supabase Auth — so session persistence is disabled to avoid
// pulling in a session that never exists.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

export const PAPERS_BUCKET = 'papers';

/** Wording for failures in the data layer. See friendlyMessage for the rules. */
export function toFriendlyError(error: unknown): string {
  if (!isSupabaseConfigured) {
    return 'NEDHub’s data isn’t available right now. Please try again later.';
  }
  return friendlyMessage(error);
}
