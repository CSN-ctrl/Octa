import { floraEmissiveIntensity, nightBlend } from "@/lib/planet-hud/day-night-cycle";

/** Night bioluminescence boost for grounded surface flora (crimson peak). */
export function surfaceFloraEmissiveIntensity(cyclePhase: number): number {
  const n = nightBlend(cyclePhase);
  const base = floraEmissiveIntensity(cyclePhase);
  if (n < 0.45) return base;
  return Math.max(base, 1.15 + n * 0.2);
}