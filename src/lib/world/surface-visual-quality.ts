import type { GraphicsTierId } from "@/lib/planet-hud/types";

export type SurfaceFloraCounts = {
  grass: number;
  fern: number;
  heroTrees: number;
  nearForestTrees: number;
  midForestTrees: number;
  rocks: number;
};

const FLORA_BY_TIER: Record<GraphicsTierId, SurfaceFloraCounts> = {
  low: { grass: 72, fern: 48, heroTrees: 9, nearForestTrees: 14, midForestTrees: 20, rocks: 38 },
  medium: { grass: 64, fern: 52, heroTrees: 9, nearForestTrees: 18, midForestTrees: 26, rocks: 48 },
  high: { grass: 110, fern: 78, heroTrees: 9, nearForestTrees: 24, midForestTrees: 34, rocks: 58 },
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