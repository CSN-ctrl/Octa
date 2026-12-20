/**
 * Network policy for post-build Puppeteer prerender (CI / Vercel build containers).
 * Only the local vite preview origin may reach the network; everything else is aborted.
 */

/**
 * @param {string} url
 * @param {{ host: string; port: number }} preview
 */
export function isAllowedPrerenderRequest(url, preview) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "data:" || parsed.protocol === "blob:" || parsed.protocol === "about:") {
      return true;
    }
    const hostOk = parsed.hostname === preview.host || parsed.hostname === "localhost";
    const portOk = parsed.port === String(preview.port) || (parsed.port === "" && preview.port === 80);
    return hostOk && portOk;
  } catch {
    return false;
  }
}

/**
 * @param {import("puppeteer-core").HTTPRequest} req
 * @param {{ host: string; port: number }} preview
 */
export function handlePrerenderRequest(req, preview) {
  const url = req.url();
  if (isAllowedPrerenderRequest(url, preview)) {
    void req.continue();
    return;
  }
  void req.abort("blockedbyclient");
}