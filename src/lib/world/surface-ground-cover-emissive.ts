import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";

export type GroundCoverEmissiveState = {
  /** Material emissiveIntensity (pre tip-mask). */
  emissiveIntensity: number;
  /** Shader uTipGlow — night peak only on tips/edges. */
  tipGlow: number;
};

const TIER_INTENSITY_CAP: Record<GraphicsTierId, number> = {
  low: 0.58,
  medium: 0.48,
  high: 0.32,
};

/** Caps night sheet bloom from instanced grass / ferns. */
export function groundCoverEmissiveForTier(
  cyclePhase: number,
  tier: GraphicsTierId,
): GroundCoverEmissiveState {
  const n = nightBlend(cyclePhase);
  const base = surfaceFloraEmissiveIntensity(cyclePhase);
  const cap = TIER_INTENSITY_CAP[tier];
  const emissiveIntensity = Math.min(cap, base * (0.22 + n * (tier === "high" ? 0.38 : 0.48)));
  const tipGlow = n * (tier === "high" ? 0.72 : 0.88);
  return { emissiveIntensity, tipGlow };
}