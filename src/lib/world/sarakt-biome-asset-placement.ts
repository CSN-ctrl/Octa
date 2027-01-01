import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z, distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { isOnSpawnPath } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { saraktCrystalLandmarkWorldXZ } from "@/lib/world/sarakt-crystal-landmark-pose";
import { EMBERFRUIT_AUTHORED_RADIUS } from "@/lib/world/sarakt-emberfruit-geometry";
import { SILVER_STONE_CLUSTER_HEIGHT } from "@/lib/world/sarakt-silver-stone-node-geometry";

/** Hero framing tree used for biome QA framing (matches buildHeroTreePlacements). */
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

export function buildEmberfruitInstanceMatrices(trees: TreePlacement[]): Matrix4[] {
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const euler = new Euler();

  const pushCluster = (t: TreePlacement, treeIndex: number, force = false) => {
    const gate = seededRandom(treeIndex * 47 + 13);
    if (!force && gate() > 0.28) return;
    const hangBase = lowestCanopyY(t);
    const clusterRnd = seededRandom(treeIndex * 19 + 3);
    const fruitCount = 3 + Math.floor(clusterRnd() * (force ? 3 : 4));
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
      euler.set(
        (clusterRnd() - 0.5) * 0.22,
        ang + Math.PI * 0.5 + (clusterRnd() - 0.5) * 0.35,
        (clusterRnd() - 0.5) * 0.18,
      );
      quat.setFromEuler(euler);
      const targetRadius = 0.12 + clusterRnd() * 0.08;
      const s = targetRadius / EMBERFRUIT_AUTHORED_RADIUS;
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

export function buildSilverStoneNodeMatrices(tier: GraphicsTierId): Matrix4[] {
  const counts: Record<GraphicsTierId, number> = { low: 10, medium: 18, high: 26 };
  const target = counts[tier];
  const rnd = seededRandom(5201);
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const up = new Vector3(0, 1, 0);

  const landmark = saraktCrystalLandmarkWorldXZ();
  const pileRnd = seededRandom(88);
  const pileCount = tier === "low" ? 6 : 10;
  for (let i = 0; i < pileCount; i++) {
    const ang = pileRnd() * Math.PI * 2;
    const rad = pileRnd() * 1.4;
    const x = landmark.x + Math.cos(ang) * rad - 1.2;
    const z = landmark.z + Math.sin(ang) * rad + 0.6;
    const y = surfaceTerrainHeight(x, z) + 0.06;
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, pileRnd() * Math.PI * 2);
    const targetH = 0.42 + pileRnd() * 0.36;
    const s = targetH / SILVER_STONE_CLUSTER_HEIGHT;
    scl.set(s, s * (0.88 + pileRnd() * 0.18), s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }

  const showcaseRnd = seededRandom(77);
  for (let i = 0; i < 4; i++) {
    const x = BIOME_SHOWCASE_TREE.x + 2.2 + showcaseRnd() * 1.4;
    const z = BIOME_SHOWCASE_TREE.z + 0.8 + showcaseRnd() * 1.2;
    const y = surfaceTerrainHeight(x, z) + 0.05;
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, showcaseRnd() * Math.PI * 2);
    const targetH = 0.55 + showcaseRnd() * 0.22;
    const s = targetH / SILVER_STONE_CLUSTER_HEIGHT;
    scl.set(s, s, s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }

  let guard = 0;
  while (mats.length < target + pileCount + 3 && guard < target * 50) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const dist = 14 + rnd() * 48;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * dist;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * dist;
    if (distXZFromSpawn(x, z) < 8) continue;
    if (isOnSpawnPath(x, z, 1.1)) continue;
    const y = surfaceTerrainHeight(x, z) + 0.05;
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, rnd() * Math.PI * 2);
    const targetH = 0.4 + rnd() * 0.38;
    const s = targetH / SILVER_STONE_CLUSTER_HEIGHT;
    scl.set(s, s * (0.82 + rnd() * 0.28), s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }
  return mats;
}

export type ThornbackSpawn = { x: number; z: number; yaw: number; seed: number };

export function thornbackSpawnsForTier(tier: GraphicsTierId): ThornbackSpawn[] {
  if (tier === "low") return [];
  const count = tier === "high" ? 5 : 3;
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
    const dist = 20 + rnd() * 28;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * dist;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * dist;
    if (isOnSpawnPath(x, z, 1.35)) continue;
    if (distXZFromSpawn(x, z) < 14) continue;
    if (Math.hypot(x - out[0].x, z - out[0].z) < 3) continue;
    out.push({ x, z, yaw: rnd() * Math.PI * 2, seed: Math.floor(rnd() * 1e6) });
  }
  return out;
}