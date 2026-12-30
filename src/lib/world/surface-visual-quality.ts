import type { GraphicsTierId } from "@/lib/planet-hud/types";

export type SurfaceFloraCounts = {
  grass: number;
  fern: number;
  heroTrees: number;
  forestTrees: number;
  rocks: number;
};

const FLORA_BY_TIER: Record<GraphicsTierId, SurfaceFloraCounts> = {
  low: { grass: 72, fern: 36, heroTrees: 4, forestTrees: 14, rocks: 38 },
  medium: { grass: 110, fern: 48, heroTrees: 4, forestTrees: 20, rocks: 48 },
  high: { grass: 160, fern: 68, heroTrees: 4, forestTrees: 28, rocks: 58 },
};

export function surfaceFloraCountsForTier(tier: GraphicsTierId): SurfaceFloraCounts {
  return FLORA_BY_TIER[tier];
}

export function surfaceBloomIntensityForTier(tier: GraphicsTierId): number {
  if (tier === "high") return 0.38;
  if (tier === "medium") return 0.55;
  return 0;
}

export function surfaceBloomEnabledForTier(tier: GraphicsTierId): boolean {
  return tier === "medium" || tier === "high";
}

export function surfaceTerrainSegmentsForTier(tier: GraphicsTierId): number {
  if (tier === "low") return 48;
  if (tier === "medium") return 72;
  return 96;
}