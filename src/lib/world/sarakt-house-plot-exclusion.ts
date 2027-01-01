import {
  forbiddenAltarPlacement,
  saraktHousePlotPlacement,
} from "@/lib/world/sarakt-biome-asset-placement";
import { saraktCrystalLandmarkWorldXZ } from "@/lib/world/sarakt-crystal-landmark-pose";

export const HOUSE_PLOT_CLEAR_RADIUS_M = 6;
export const ALTAR_CLEAR_RADIUS_M = 4;

/** Clear zone around house + log pile — no trees, flora scatter, nodes, or stray logs. */
export function isInHousePlotExclusion(
  x: number,
  z: number,
  radius = HOUSE_PLOT_CLEAR_RADIUS_M,
): boolean {
  const plot = saraktHousePlotPlacement();
  const centers = [
    { x: plot.houseX, z: plot.houseZ },
    { x: plot.pileX, z: plot.pileZ },
  ];
  return centers.some((c) => Math.hypot(x - c.x, z - c.z) < radius);
}

/** Clear disk around the Forbidden Technique altar — trees / tall flora / logs only. */
export function isInAltarExclusion(
  x: number,
  z: number,
  radius = ALTAR_CLEAR_RADIUS_M,
): boolean {
  const altar = forbiddenAltarPlacement();
  if (Math.hypot(x - altar.x, z - altar.z) < radius) return true;
  const landmark = saraktCrystalLandmarkWorldXZ();
  return Math.hypot(x - landmark.x, z - landmark.z) < 3;
}

export function isInBiomePropClearZone(x: number, z: number): boolean {
  return isInHousePlotExclusion(x, z) || isInAltarExclusion(x, z);
}