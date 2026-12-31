const SESSION_KEY = "saraktRimDebug";

/** QA: `?saraktRimDebug=1` (persisted for SPA enter) forces canopy to pure red. */
export function readSaraktRimDebugForce(): number {
  if (typeof window === "undefined") return 0;
  try {
    if (sessionStorage.getItem(SESSION_KEY) === "1") return 1;
  } catch {
    /* private mode */
  }
  const raw = new URLSearchParams(window.location.search).get("saraktRimDebug");
  if (raw === "1" || raw === "true") {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
    return 1;
  }
  return 0;
}

export function clearSaraktRimDebugSession(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}