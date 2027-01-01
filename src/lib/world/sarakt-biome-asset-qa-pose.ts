import { BIOME_SHOWCASE_TREE } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktCrystalLandmarkWorldXZ } from "@/lib/world/sarakt-crystal-landmark-pose";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

/** Frames showcase tree fruit, nearby silver nodes, and Thornback (medium/high). */
export function saraktBiomeAssetQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const lookX = BIOME_SHOWCASE_TREE.x + 3.5;
  const lookZ = BIOME_SHOWCASE_TREE.z - 1.2;
  const x = BIOME_SHOWCASE_TREE.x - 7.5;
  const z = BIOME_SHOWCASE_TREE.z - 3.5;
  return {
    x,
    z,
    yaw: Math.atan2(lookX - x, lookZ - z),
    pitch: -0.038,
  };
}

export function saraktCrystalSilverPileQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const { x: lx, z: lz } = saraktCrystalLandmarkWorldXZ();
  const x = lx - 5.5;
  const z = lz + 2.5;
  return {
    x,
    z,
    yaw: Math.atan2(lx - x, lz - z),
    pitch: -0.055,
  };
}

export function biomeShowcaseTerrainY(): number {
  return surfaceTerrainHeight(BIOME_SHOWCASE_TREE.x, BIOME_SHOWCASE_TREE.z);
}