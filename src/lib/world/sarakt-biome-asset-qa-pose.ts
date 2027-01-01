import {
  BIOME_SHOWCASE_TREE,
  saraktHousePlotPlacement,
  type ThornbackSpawn,
} from "@/lib/world/sarakt-biome-asset-placement";
import {
  saraktCrystalLandmarkQaPose,
  saraktCrystalLandmarkWorldXZ,
} from "@/lib/world/sarakt-crystal-landmark-pose";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

/** Frames showcase tree emberfruit clusters and nearby silver stone nodes. */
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

const SHOWCASE_THORN: ThornbackSpawn = { x: -8.05, z: -10.55, yaw: 0.15, seed: 610301 };

export function saraktThornbackV2QaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const x = SHOWCASE_THORN.x - 4.2;
  const z = SHOWCASE_THORN.z - 1.8;
  return {
    x,
    z,
    yaw: Math.atan2(SHOWCASE_THORN.x - x, SHOWCASE_THORN.z - z),
    pitch: -0.048,
  };
}

export function saraktHousePlotQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const plot = saraktHousePlotPlacement();
  const x = plot.houseX + Math.sin(plot.houseYaw) * 8.5;
  const z = plot.houseZ + Math.cos(plot.houseYaw) * 8.5;
  return {
    x,
    z,
    yaw: Math.atan2(plot.houseX - x, plot.houseZ - z),
    pitch: -0.038,
  };
}

export const saraktForbiddenAltarQaPose = saraktCrystalLandmarkQaPose;

/** Mid-path framing for pack beast haul. */
export function saraktPackBeastPathQaPose(): {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
} {
  const along = 22;
  const wander = Math.sin(along * 0.19 + 0.4) * 1.65;
  const beastX = 0.35 + wander + 0.32;
  const beastZ = 5.5 - along;
  const x = beastX + 5.5;
  const z = beastZ + 2;
  return {
    x,
    z,
    yaw: Math.atan2(beastX - x, beastZ - z),
    pitch: -0.055,
  };
}