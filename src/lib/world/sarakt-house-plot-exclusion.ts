import { saraktHousePlotPlacement } from "@/lib/world/sarakt-biome-asset-placement";

export const HOUSE_PLOT_CLEAR_RADIUS_M = 6;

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