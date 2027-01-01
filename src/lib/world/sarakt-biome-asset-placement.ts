import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z, distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import { isOnSpawnPath, pathWanderX } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { saraktCrystalLandmarkWorldXZ } from "@/lib/world/sarakt-crystal-landmark-pose";
import {
  isInBiomePropClearZone,
  isInHousePlotExclusion,
} from "@/lib/world/sarakt-house-plot-exclusion";
import {
  DUSKPLUM_GLB_HEIGHT,
  DUSKPLUM_TARGET_HEIGHT,
  EMBERFRUIT_GLB_MAX_RADIUS,
  HOUSE_STONE_TRUNK_GLB_SCALE,
  SILVER_STONE_NODE_GLB_HEIGHT,
  SILVER_STONE_PILE_GLB_HEIGHT,
  WHITE_TRUNK_LOG_GLB_LENGTH,
  WHITE_TRUNK_LOG_PILE_GLB_HEIGHT,
} from "@/lib/world/sarakt-biome-asset-manifest";

/** Hero framing tree (Pale Crown / branching silver). */
export const BIOME_SHOWCASE_TREE = {
  x: SURFACE_SPAWN_X - 5.5,
  z: SURFACE_SPAWN_Z - 15.5,
};

function trunkHeightFor(t: TreePlacement): number {
  const scale = t.scale ?? 1;
  const variant = t.sizeVariant ?? "forest";
  const trunk = variant === "framing" ? 4.6 : variant === "hero" ? 3.6 : 2.65;
  return trunk * scale;
}

function lowestCanopyY(t: TreePlacement): number {
  return t.y + trunkHeightFor(t) * 0.48;
}

const EMBERFRUIT_TREE_GATE = 0.27;
const DUSKPLUM_TREE_GATE = 0.15;
/** ~28 m from default spawn camera — mid-distance beside the wander path. */
const HOUSE_PLOT_PATH_ALONG = 32;
const HOUSE_PLOT_PATH_SIDE_M = 9;
const HOUSE_PLOT_34_YAW_BIAS = Math.PI * 0.28;

/** Mutually exclusive per-tree rolls (ember ~27%, duskplum ~15% of the rest). */
export function treeDecorationFlags(
  treeIndex: number,
  forceEmber = false,
): { ember: boolean; duskplum: boolean } {
  const rnd = seededRandom(treeIndex * 48271 + 17);
  const ember = forceEmber || rnd() <= EMBERFRUIT_TREE_GATE;
  const duskplum = !ember && rnd() <= DUSKPLUM_TREE_GATE;
  return { ember, duskplum };
}

export function treeIndexGetsEmberfruit(treeIndex: number, force = false): boolean {
  return treeDecorationFlags(treeIndex, force).ember;
}

/** Tree indices that carry emberfruit (for duskplum exclusion). */
export function treeIndicesWithEmberfruit(trees: TreePlacement[]): Set<number> {
  const set = new Set<number>();
  trees.forEach((_, i) => {
    if (treeIndexGetsEmberfruit(i)) set.add(i);
  });
  const showcaseIdx = trees.findIndex(
    (t) => Math.hypot(t.x - BIOME_SHOWCASE_TREE.x, t.z - BIOME_SHOWCASE_TREE.z) < 2.5,
  );
  if (showcaseIdx >= 0) set.add(showcaseIdx);
  return set;
}

/** ~20–30% of Pale Crown (branching silver) trees get emberfruit under canopy edge. */
export function buildEmberfruitInstanceMatrices(trees: TreePlacement[]): Matrix4[] {
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const euler = new Euler();

  const pushCluster = (t: TreePlacement, treeIndex: number, force = false) => {
    if (isInBiomePropClearZone(t.x, t.z)) return;
    if (!treeIndexGetsEmberfruit(treeIndex, force)) return;
    const hangBase = lowestCanopyY(t);
    const clusterRnd = seededRandom(treeIndex * 19 + 3);
    const fruitCount = 3 + Math.floor(clusterRnd() * 4);
    const edgeYaw = t.yaw ?? 0;
    for (let f = 0; f < fruitCount; f++) {
      const ring = 0.58 + clusterRnd() * 0.42;
      const ang = edgeYaw + (clusterRnd() - 0.5) * 1.1 + f * 0.35;
      const oy = -0.12 - clusterRnd() * 0.28 - f * 0.025;
      pos.set(
        t.x + Math.cos(ang) * ring,
        hangBase + oy,
        t.z + Math.sin(ang) * ring,
      );
      if (isInBiomePropClearZone(pos.x, pos.z)) continue;
      euler.set(
        (clusterRnd() - 0.5) * 0.22,
        ang + Math.PI * 0.5 + (clusterRnd() - 0.5) * 0.35,
        (clusterRnd() - 0.5) * 0.18,
      );
      quat.setFromEuler(euler);
      const targetRadius = 0.15 + clusterRnd() * 0.05;
      const s = targetRadius / EMBERFRUIT_GLB_MAX_RADIUS;
      scl.set(s, s, s);
      tmp.compose(pos, quat, scl);
      mats.push(tmp.clone());
    }
  };

  trees.forEach((t, i) => pushCluster(t, i));

  const showcaseTree = trees.find(
    (t) => Math.hypot(t.x - BIOME_SHOWCASE_TREE.x, t.z - BIOME_SHOWCASE_TREE.z) < 2.5,
  );
  if (showcaseTree) pushCluster(showcaseTree, 9001, true);

  return mats;
}

type PathSample = { x: number; z: number; along: number };

const SPAWN_CAMERA_CLEAR_M = 6;

function distFromSpawnCamera(x: number, z: number): number {
  return Math.hypot(x - DEFAULT_GROUNDED_POSE.x, z - DEFAULT_GROUNDED_POSE.z);
}

/** Skip or shrink silver nodes that would dominate the default spawn camera cone. */
function silverNodeTargetHeight(x: number, z: number, targetH: number): number | null {
  const d = distFromSpawnCamera(x, z);
  if (d < SPAWN_CAMERA_CLEAR_M) return null;
  if (d < 10) return targetH * (0.42 + ((d - SPAWN_CAMERA_CLEAR_M) / 4) * 0.58);
  return targetH;
}

function sampleNearPath(rnd: () => number, halfWidth: number): PathSample {
  const along = 3 + rnd() * 46;
  const z = SURFACE_SPAWN_Z - along;
  const centerX = SURFACE_SPAWN_X + pathWanderX(along);
  const side = rnd() > 0.5 ? 1 : -1;
  const off = halfWidth + rnd() * 2.6;
  return { x: centerX + side * off, z, along };
}

/** Scatter silver stone nodes beside the wander path (not on the trail). */
export function buildSilverStoneNodeMatrices(tier: GraphicsTierId): Matrix4[] {
  const counts: Record<GraphicsTierId, number> = { low: 0, medium: 10, high: 14 };
  const target = counts[tier];
  if (target === 0) return [];

  const rnd = seededRandom(5201);
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const up = new Vector3(0, 1, 0);

  const showcaseRnd = seededRandom(77);
  for (let i = 0; i < 3; i++) {
    const sample = sampleNearPath(showcaseRnd, 2.8);
    const x = sample.x + (showcaseRnd() - 0.5) * 1.2;
    const z = sample.z + (showcaseRnd() - 0.5) * 1.2;
    if (isOnSpawnPath(x, z, 1.05)) continue;
    if (isInHousePlotExclusion(x, z)) continue;
    const targetH0 = 0.48 + showcaseRnd() * 0.28;
    const targetH = silverNodeTargetHeight(x, z, targetH0);
    if (targetH == null) continue;
    const y = surfaceTerrainHeight(x, z);
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, showcaseRnd() * Math.PI * 2);
    const s = targetH / SILVER_STONE_NODE_GLB_HEIGHT;
    scl.set(s, s * (0.9 + showcaseRnd() * 0.12), s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }

  let guard = 0;
  while (mats.length < target && guard < target * 40) {
    guard += 1;
    const sample = sampleNearPath(rnd, 2.2);
    const { x, z } = sample;
    if (isOnSpawnPath(x, z, 1.15)) continue;
    if (isInHousePlotExclusion(x, z)) continue;
    const targetH0 = 0.4 + rnd() * 0.38;
    const targetH = silverNodeTargetHeight(x, z, targetH0);
    if (targetH == null) continue;
    const y = surfaceTerrainHeight(x, z);
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, rnd() * Math.PI * 2);
    const s = targetH / SILVER_STONE_NODE_GLB_HEIGHT;
    scl.set(s, s * (0.85 + rnd() * 0.2), s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }
  return mats;
}

/** Crystal landmark heap — silver-stone-pile.glb instances only. */
export function buildSilverStonePileMatrices(tier: GraphicsTierId): Matrix4[] {
  if (tier === "low") return [];
  const landmark = saraktCrystalLandmarkWorldXZ();
  const pileRnd = seededRandom(88);
  const pileCount = tier === "medium" ? 5 : 8;
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const up = new Vector3(0, 1, 0);

  for (let i = 0; i < pileCount; i++) {
    const ang = pileRnd() * Math.PI * 2;
    const rad = pileRnd() * 1.35;
    const x = landmark.x + Math.cos(ang) * rad - 0.8;
    const z = landmark.z + Math.sin(ang) * rad + 0.45;
    const y = surfaceTerrainHeight(x, z);
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, pileRnd() * Math.PI * 2);
    const targetH = 0.32 + pileRnd() * 0.14;
    const s = targetH / SILVER_STONE_PILE_GLB_HEIGHT;
    scl.set(s, s * (0.88 + pileRnd() * 0.16), s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }
  return mats;
}

export type ThornbackSpawn = { x: number; z: number; yaw: number; seed: number };

/** 2–3 slow wanderers at forest edge (medium/high); QA showcase pinned near hero tree. */
export function thornbackSpawnsForTier(tier: GraphicsTierId): ThornbackSpawn[] {
  if (tier === "low") return [];
  const count = tier === "high" ? 3 : 2;
  const rnd = seededRandom(6103);
  const out: ThornbackSpawn[] = [
    {
      x: -8.05,
      z: -10.55,
      yaw: 0.15,
      seed: 610301,
    },
  ];
  let guard = 0;
  while (out.length < count && guard < 80) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const dist = 22 + rnd() * 16;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * dist;
    const z = SURFACE_SPAWN_Z - 10 + Math.sin(ang) * (dist * 0.55);
    if (isOnSpawnPath(x, z, 1.4)) continue;
    if (distXZFromSpawn(x, z) < 17 || distXZFromSpawn(x, z) > 42) continue;
    if (Math.hypot(x - out[0].x, z - out[0].z) < 4) continue;
    out.push({ x, z, yaw: rnd() * Math.PI * 2, seed: Math.floor(rnd() * 1e6) });
    if (out.length >= count) break;
  }
  return out.slice(0, count);
}

/** Duskplum on ~15% of Pale Crown trees that do not carry emberfruit. */
export function buildDuskplumInstanceMatrices(
  trees: TreePlacement[],
  tier: GraphicsTierId,
): Matrix4[] {
  if (tier === "low") return [];
  const emberTrees = treeIndicesWithEmberfruit(trees);
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const euler = new Euler();
  const scale = DUSKPLUM_TARGET_HEIGHT / DUSKPLUM_GLB_HEIGHT;

  const pushCluster = (t: TreePlacement, treeIndex: number) => {
    if (isInBiomePropClearZone(t.x, t.z)) return;
    const flags = treeDecorationFlags(treeIndex);
    if (!flags.duskplum || emberTrees.has(treeIndex)) return;
    const hangBase = lowestCanopyY(t);
    const clusterRnd = seededRandom(treeIndex * 29 + 5);
    const fruitCount = 2 + Math.floor(clusterRnd() * 3);
    const edgeYaw = t.yaw ?? 0;
    for (let f = 0; f < fruitCount; f++) {
      const ring = 0.52 + clusterRnd() * 0.38;
      const ang = edgeYaw + (clusterRnd() - 0.5) * 0.95 + f * 0.42 + 0.6;
      const oy = -0.08 - clusterRnd() * 0.22 - f * 0.02;
      pos.set(
        t.x + Math.cos(ang) * ring,
        hangBase + oy,
        t.z + Math.sin(ang) * ring,
      );
      if (isInBiomePropClearZone(pos.x, pos.z)) continue;
      euler.set(
        (clusterRnd() - 0.5) * 0.18,
        ang + Math.PI * 0.5 + (clusterRnd() - 0.5) * 0.3,
        (clusterRnd() - 0.5) * 0.14,
      );
      quat.setFromEuler(euler);
      scl.set(scale, scale, scale);
      tmp.compose(pos, quat, scl);
      mats.push(tmp.clone());
    }
  };

  trees.forEach((t, i) => pushCluster(t, i));
  return mats;
}

export function buildWhiteTrunkLogMatrices(tier: GraphicsTierId): Matrix4[] {
  if (tier === "low") return [];
  const count = tier === "high" ? 3 : 2;
  const rnd = seededRandom(8803);
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const up = new Vector3(0, 1, 0);
  let guard = 0;
  while (mats.length < count && guard < 60) {
    guard += 1;
    const sample = sampleNearPath(rnd, 1.85);
    const side = rnd() > 0.5 ? 1 : -1;
    const x = sample.x + side * (0.4 + rnd() * 0.5);
    const z = sample.z + (rnd() - 0.5) * 0.8;
    if (isOnSpawnPath(x, z, 1.1)) continue;
    if (isInBiomePropClearZone(x, z)) continue;
    const y = surfaceTerrainHeight(x, z);
    pos.set(x, y + 0.04, z);
    const yaw = rnd() * Math.PI * 2;
    quat.setFromAxisAngle(up, yaw);
    const len = 1.0 + rnd() * 0.25;
    const s = len / WHITE_TRUNK_LOG_GLB_LENGTH;
    scl.set(s, s * 0.85, s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }
  return mats;
}

export type HousePlotPlacement = {
  houseX: number;
  houseZ: number;
  houseYaw: number;
  pileX: number;
  pileZ: number;
  pileYaw: number;
};

/** Single stone+trunk house and log pile — 25–35 m from spawn camera, path-adjacent, 3/4 toward spawn. */
export function saraktHousePlotPlacement(): HousePlotPlacement {
  const along = HOUSE_PLOT_PATH_ALONG;
  const z = SURFACE_SPAWN_Z - along;
  const pathX = SURFACE_SPAWN_X + pathWanderX(along);
  const houseX = pathX + HOUSE_PLOT_PATH_SIDE_M;
  const houseZ = z + 0.2;
  const houseYaw =
    Math.atan2(DEFAULT_GROUNDED_POSE.x - houseX, DEFAULT_GROUNDED_POSE.z - houseZ) +
    HOUSE_PLOT_34_YAW_BIAS;
  const pileX = houseX - Math.cos(houseYaw) * 2.6 - Math.sin(houseYaw) * 1.1;
  const pileZ = houseZ - Math.sin(houseYaw) * 2.6 + Math.cos(houseYaw) * 1.1;
  const pileYaw = houseYaw + 0.38;
  return { houseX, houseZ, houseYaw, pileX, pileZ, pileYaw };
}

export function housePlotHouseScale(): number {
  return HOUSE_STONE_TRUNK_GLB_SCALE;
}

export function housePlotLogPileScale(): number {
  const targetH = 0.62;
  return targetH / WHITE_TRUNK_LOG_PILE_GLB_HEIGHT;
}

/** Beside silver pile / outcrop — path-facing flank of the crystal landmark. */
export function forbiddenAltarPlacement(): { x: number; z: number; yaw: number } {
  const landmark = saraktCrystalLandmarkWorldXZ();
  const x = landmark.x + 2.85;
  const z = landmark.z + 1.35;
  const yaw = Math.atan2(landmark.x - x, landmark.z - z) + Math.PI * 0.5;
  return { x, z, yaw };
}