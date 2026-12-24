import type { GraphicsTierId } from "@/lib/planet-hud/types";

export type SurfaceFloraCounts = {
  grass: number;
  fern: number;
  heroTrees: number;
  forestTrees: number;
  rocks: number;
};

const FLORA_BY_TIER: Record<GraphicsTierId, SurfaceFloraCounts> = {
  low: { grass: 900, fern: 140, heroTrees: 2, forestTrees: 28, rocks: 42 },
  medium: { grass: 2800, fern: 380, heroTrees: 2, forestTrees: 44, rocks: 58 },
  high: { grass: 5500, fern: 650, heroTrees: 2, forestTrees: 62, rocks: 72 },
};

export function surfaceFloraCountsForTier(tier: GraphicsTierId): SurfaceFloraCounts {
  return FLORA_BY_TIER[tier];
}

export function surfaceBloomEnabledForTier(tier: GraphicsTierId): boolean {
  return tier === "medium" || tier === "high";
}

export function surfaceTerrainSegmentsForTier(tier: GraphicsTierId): number {
  if (tier === "low") return 48;
  if (tier === "medium") return 72;
  return 96;
}