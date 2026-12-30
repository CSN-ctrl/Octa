import type { GraphicsTierId, GraphicsTierSettings, PlanetHudManifest } from "@/lib/planet-hud/types";

export const DEFAULT_GRAPHICS_TIER: GraphicsTierId = "medium";

export function graphicsTierSettingsFromManifest(
  manifest: PlanetHudManifest,
  tier: GraphicsTierId,
): GraphicsTierSettings {
  const row = manifest.graphicsTiers[tier];
  if (!row) {
    throw new Error(`Missing graphicsTiers.${tier} in manifest`);
  }
  return {
    pixelRatioCap: row.pixelRatioCap,
    normalMap: row.normalMap,
    shadows: tier === "low" ? false : tier === "medium" ? true : row.shadows !== false,
    plotZoomTrees: row.plotZoomTrees,
    plotZoomGrassTufts: row.plotZoomGrassTufts,
    grassWind: tier === "high" && Boolean(row.grassWind),
  };
}

export function downgradeTier(tier: GraphicsTierId): GraphicsTierId | null {
  if (tier === "high") return "medium";
  if (tier === "medium") return "low";
  return null;
}

export const GRAPHICS_TIER_LABEL: Record<GraphicsTierId, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};