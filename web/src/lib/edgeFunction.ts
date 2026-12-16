import { errorMessage, GENERIC_ERROR_MESSAGE, NETWORK_ERROR_MESSAGE } from './errors';
import { firebaseAuth } from './firebase';

export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Sign in again to continue.';

export function isSessionExpired(message: string | null | undefined): boolean {
  return message === SESSION_EXPIRED_MESSAGE;
}

/** True when the deployed function predates the action being called. Callers
 *  can fall back to the older path, so the site and the functions do not have
 *  to be released at the same moment. */
export function isUnknownActionError(error: unknown): boolean {
  return /^Unknown \w+ action/i.test(errorMessage(error));
}

/** Calls one of our Supabase Edge Functions as the signed-in user. The
 *  function verifies the Firebase token itself and decides what is allowed. */
export async function callEdgeFunction<T>(
  url: string,
  action: string,
  payload: Record<string, unknown>,
): Promise<T> {
  let token: string | undefined;
  try {
    // currentUser is null until Firebase has read the saved session, which is
    // still in progress right after a page refresh.
    await firebaseAuth.authStateReady();
    token = await firebaseAuth.currentUser?.getIdToken();
  } catch (error) {
    throw new Error(
      (error as { code?: string })?.code === 'auth/network-request-failed'
        ? NETWORK_ERROR_MESSAGE
        : SESSION_EXPIRED_MESSAGE,
    );
  }
  if (!token) throw new Error(SESSION_EXPIRED_MESSAGE);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }

  const result = (await response.json().catch(() => null)) as { data?: T; error?: string } | null;
  if (!response.ok) {
    if (/^(Missing|Invalid) Firebase token/.test(result?.error ?? '')) throw new Error(SESSION_EXPIRED_MESSAGE);
    throw new Error(result?.error || GENERIC_ERROR_MESSAGE);
  }
  return result?.data as T;
}
