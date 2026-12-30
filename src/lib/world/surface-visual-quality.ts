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
  low: { grass: 95, fern: 42, heroTrees: 9, nearForestTrees: 16, midForestTrees: 22, rocks: 38 },
  medium: { grass: 130, fern: 55, heroTrees: 9, nearForestTrees: 22, midForestTrees: 30, rocks: 48 },
  high: { grass: 175, fern: 72, heroTrees: 9, nearForestTrees: 28, midForestTrees: 38, rocks: 58 },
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