/**
 * Public marketing/docs paths pre-rendered at build time for crawlers.
 * Keep in sync with `public/sitemap.xml` (plus app-only public paths not listed there).
 */
export const PUBLIC_PRERENDER_ROUTES: readonly string[] = [
  "/",
  "/universe",
  "/world",
  "/business",
  "/ilo",
  "/lore",
  "/support",
  "/faq",
  "/terms",
  "/privacy",
  "/cookies",
  "/compliance",
  "/nanofiber-research",
  "/docs",
  "/docs/getting-started",
  "/docs/features",
  "/docs/phases",
  "/docs/economy",
  "/docs/paths",
  "/docs/paths/landowner",
  "/docs/paths/worker",
  "/docs/structures",
  "/docs/jobs",
  "/docs/sovereignty",
  "/docs/sovereignty/city",
  "/docs/sovereignty/planet",
  "/docs/sovereignty/star-system",
];

/** Puppeteer route used to capture the NotFound shell for `dist/404.html`. */
export const PRERENDER_NOT_FOUND_PROBE_PATH = "/__prerender-not-found-probe__";