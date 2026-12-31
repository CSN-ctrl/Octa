import type { CanopyVolumeCard } from "@/lib/world/sarakt-canopy-volume-cards";

/** Approximate opaque fill fraction per v3c canopy atlas cell (0–7). */
export const CANOPY_SHAPE_ALPHA_COVERAGE = [
  0.91, 0.86, 0.83, 0.51, 0.79, 0.71, 0.46, 0.84,
] as const;

export const CANOPY_MIN_ALPHA_COVERAGE = 0.58;

/** Crossed-planes radius multiplier at scale 1 (see `buildCanopyClumpCrossGeometry`). */
export const CANOPY_CLUMP_HALF_EXTENT = 0.58;

export const CANOPY_SHELL_CLAMP_R = 1.0;

export function canopyShapeHasViableCoverage(shapeIndex: number): boolean {
  const i = Math.max(0, Math.min(7, Math.floor(shapeIndex)));
  return CANOPY_SHAPE_ALPHA_COVERAGE[i]! >= CANOPY_MIN_ALPHA_COVERAGE;
}

/** Drop inner filler cards and sparse atlas shapes that read as stray flakes. */
export function pruneCanopyVolumeCards(cards: CanopyVolumeCard[]): CanopyVolumeCard[] {
  return cards.filter(
    (c) => c.scale >= 0.6 && canopyShapeHasViableCoverage(c.shapeIndex),
  );
}

/** Centroid radius so card geometry stays within `shellR × R` (default 1.0R). */
export function canopyCentroidMaxReach(
  crownRadius: number,
  cardScale: number,
  shellR = CANOPY_SHELL_CLAMP_R,
): number {
  const half = cardScale * CANOPY_CLUMP_HALF_EXTENT;
  return Math.max(crownRadius * 0.36, crownRadius * shellR - half);
}