/** True while `next build` prerenders. A page that can't reach the database
 *  then renders empty and retries in the browser, so the build still passes.
 *  At runtime the same failure should be thrown: Next keeps serving the last
 *  good copy instead of caching an empty page. */
export function isBuildTime(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}
