/**
 * Hide horizon-related layers for root-cause QA on preview.
 *
 * Usage:
 * - URL: `/world?saraktHorizonDebug=impostors,rocks`
 * - Console: `window.__SARAKT_HORIZON_DEBUG_HIDE__='impostors'; window.dispatchEvent(new Event('sarakt-surface-horizon-debug'))`
 *
 * Layers: impostors | groundDressing | rocks | skyHorizonStrip | mountains | midForest
 */
export const SARAKT_HORIZON_DEBUG_LAYERS = [
  "impostors",
  "groundDressing",
  "rocks",
  "skyHorizonStrip",
  "mountains",
  "midForest",
] as const;

export type SaraktHorizonDebugLayer = (typeof SARAKT_HORIZON_DEBUG_LAYERS)[number];

export const SARAKT_HORIZON_DEBUG_EVENT = "sarakt-surface-horizon-debug";

declare global {
  interface Window {
    __SARAKT_HORIZON_DEBUG_HIDE__?: string;
  }
}

function parseHideCsv(raw: string): Set<SaraktHorizonDebugLayer> {
  const out = new Set<SaraktHorizonDebugLayer>();
  for (const part of raw.split(",")) {
    const id = part.trim() as SaraktHorizonDebugLayer;
    if ((SARAKT_HORIZON_DEBUG_LAYERS as readonly string[]).includes(id)) {
      out.add(id);
    }
  }
  return out;
}

export function readSaraktHorizonDebugHidden(): Set<SaraktHorizonDebugLayer> {
  if (typeof window === "undefined") return new Set();
  const fromWindow = window.__SARAKT_HORIZON_DEBUG_HIDE__ ?? "";
  const fromQuery = new URLSearchParams(window.location.search).get("saraktHorizonDebug") ?? "";
  const merged = [fromWindow, fromQuery].filter(Boolean).join(",");
  return parseHideCsv(merged);
}

export function isSaraktHorizonLayerHidden(
  layer: SaraktHorizonDebugLayer,
  hidden: Set<SaraktHorizonDebugLayer>,
): boolean {
  return hidden.has(layer);
}