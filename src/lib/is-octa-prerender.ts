/** True during headless SEO prerender (`scripts/governance/prerender-public-routes.mjs`). */
export function isOctaPrerender(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as Window & { __OCTA_PRERENDER__?: boolean };
  return Boolean(w.__OCTA_PRERENDER__);
}