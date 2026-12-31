const RIM_KEY = "saraktRimDebug";
const TEX_KEY = "saraktCanopyTexDebug";

function readQueryParam(name: string, sessionKey: string): number {
  if (typeof window === "undefined") return 0;
  if (typeof document !== "undefined" && document.documentElement.dataset[sessionKey] === "1") {
    return 1;
  }
  try {
    if (sessionStorage.getItem(sessionKey) === "1") return 1;
  } catch {
    /* private mode */
  }
  const raw = new URLSearchParams(window.location.search).get(name);
  if (raw === "1" || raw === "true") {
    try {
      sessionStorage.setItem(sessionKey, "1");
    } catch {
      /* ignore */
    }
    return 1;
  }
  return 0;
}

/** QA: `?saraktRimDebug=1` forces canopy to pure red. */
export function readSaraktRimDebugForce(): number {
  return readQueryParam("saraktRimDebug", RIM_KEY);
}

/** QA: `?saraktCanopyTexDebug=1` shows raw atlas RGB on crowns. */
export function readSaraktCanopyTexDebugForce(): number {
  return readQueryParam("saraktCanopyTexDebug", TEX_KEY);
}