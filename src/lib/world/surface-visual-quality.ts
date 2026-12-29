import type { GraphicsTierId } from "@/lib/planet-hud/types";

export type SurfaceFloraCounts = {
  grass: number;
  fern: number;
  heroTrees: number;
  forestTrees: number;
  rocks: number;
};

const FLORA_BY_TIER: Record<GraphicsTierId, SurfaceFloraCounts> = {
  low: { grass: 1400, fern: 220, heroTrees: 3, forestTrees: 28, rocks: 42 },
  medium: { grass: 3600, fern: 520, heroTrees: 3, forestTrees: 44, rocks: 58 },
  high: { grass: 5600, fern: 820, heroTrees: 3, forestTrees: 62, rocks: 72 },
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