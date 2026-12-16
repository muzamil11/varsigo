import type { UserRow } from './database.types';

const AUTH_STEPS = ['/login', '/onboarding-name', '/privacy-notice'];

/** Accepts only a path on this site. Anything else (another origin, `//host`,
 *  a sign-in step that would loop) returns null. */
export function safeRedirect(target: string | null | undefined): string | null {
  if (!target || !target.startsWith('/')) return null;
  try {
    const base = 'https://internal.invalid';
    const url = new URL(target, base);
    if (url.origin !== base) return null;
    if (AUTH_STEPS.includes(url.pathname)) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/** Adds where to return to onto a sign-in step. */
export function withRedirect(path: string, redirectTo?: string | null): string {
  const safe = safeRedirect(redirectTo);
  return safe && safe !== '/' ? `${path}?redirect=${encodeURIComponent(safe)}` : path;
}

/** Where someone goes next after signing in: name, then privacy notice, then
 *  the page they came from. Each step carries that page forward. */
export function getPostAuthRoute(
  user: UserRow | null,
  privacyAccepted: boolean,
  redirectTo?: string | null,
): string {
  if (!user) return withRedirect('/login', redirectTo);
  if (!user.name) return withRedirect('/onboarding-name', redirectTo);
  if (!privacyAccepted) return withRedirect('/privacy-notice', redirectTo);
  return safeRedirect(redirectTo) ?? '/';
}
