/** Supabase reports failures as plain objects ({ message, code, details }),
 *  not Error instances, so `instanceof Error` alone misses every one. */
export function errorMessage(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message ?? '');
  }
  return '';
}

export function errorCode(error: unknown): string | null {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' && code ? code : null;
  }
  return null;
}

/** An older database that lacks a newer column or table. */
export function isMissingSchemaError(error: unknown): boolean {
  return /does not exist|could not find .* (?:relationship|column|table)|schema cache/i.test(
    errorMessage(error),
  );
}

/** No such row, or an id that could never match one (a malformed UUID). */
export function isNotFoundError(error: unknown): boolean {
  const code = errorCode(error);
  return code === 'PGRST116' || code === '22P02';
}

export const NETWORK_ERROR_MESSAGE = 'We couldn’t reach NEDHub. Check your connection and try again.';
export const GENERIC_ERROR_MESSAGE = 'Something went wrong on our side. Please try again.';

/** Turns any failure into a sentence a student can act on. Database wording is
 *  logged rather than shown. */
export function friendlyMessage(error: unknown): string {
  const message = errorMessage(error);
  const code = errorCode(error);

  if (/failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(message)) {
    return NETWORK_ERROR_MESSAGE;
  }
  if (code === '23505') return 'That already exists.';
  if (code === '42501') return 'You don’t have permission to do that.';
  if (error instanceof Error && !code && message) return message;

  if (message) console.error('[data]', code ?? '', message);
  return GENERIC_ERROR_MESSAGE;
}

export function messageOf(error: unknown, fallback = GENERIC_ERROR_MESSAGE): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
