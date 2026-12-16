/** The address shown on Contact and the policy pages. Null when the site has
 *  none configured, so pages can say so instead of showing a made-up one. */
export const CONTACT_EMAIL: string | null =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || process.env.NEXT_PUBLIC_ADMIN_EMAIL || null;
