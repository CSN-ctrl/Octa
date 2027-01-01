import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z, distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { isOnSpawnPath } from "@/lib/world/surface-path-utils";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { saraktCrystalLandmarkWorldXZ } from "@/lib/world/sarakt-crystal-landmark-pose";

function canopyHangY(t: TreePlacement): number {
  const scale = t.scale ?? 1;
  const variant = t.sizeVariant ?? "forest";
  const trunk =
    variant === "framing" ? 4.6 : variant === "hero" ? 3.6 : 2.65;
  return t.y + trunk * scale * 0.78;
}

export function buildEmberfruitInstanceMatrices(trees: TreePlacement[]): Matrix4[] {
  const mats: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const euler = new Euler();

  trees.forEach((t, treeIndex) => {
    const rnd = seededRandom(treeIndex * 47 + 13);
    if (rnd() > 0.28) return;
    const hangBase = canopyHangY(t);
    const clusterRnd = seededRandom(treeIndex * 19 + 3);
    const fruitCount = 3 + Math.floor(clusterRnd() * 4);
    for (let f = 0; f < fruitCount; f++) {
      const ox = (clusterRnd() - 0.5) * 0.55;
      const oz = (clusterRnd() - 0.5) * 0.55;
      const oy = -clusterRnd() * 0.35 - f * 0.04;
      pos.set(t.x + ox, hangBase + oy, t.z + oz);
      euler.set(
        (clusterRnd() - 0.5) * 0.4,
        (t.yaw ?? 0) + clusterRnd() * Math.PI * 2,
        (clusterRnd() - 0.5) * 0.35,
      );
      quat.setFromEuler(euler);
      const s = 0.85 + clusterRnd() * 0.45;
      scl.set(s, s * 1.05, s);
      tmp.compose(pos, quat, scl);
      mats.push(tmp.clone());
    }
  });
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
    const y = surfaceTerrainHeight(x, z);
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, pileRnd() * Math.PI * 2);
    const s = 0.9 + pileRnd() * 0.55;
    scl.set(s, s * (0.85 + pileRnd() * 0.25), s);
    tmp.compose(pos, quat, scl);
    mats.push(tmp.clone());
  }

  let guard = 0;
  while (mats.length < target + pileCount && guard < target * 50) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const dist = 14 + rnd() * 48;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * dist;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * dist;
    if (distXZFromSpawn(x, z) < 8) continue;
    if (isOnSpawnPath(x, z, 1.1)) continue;
    const y = surfaceTerrainHeight(x, z);
    pos.set(x, y, z);
    quat.setFromAxisAngle(up, rnd() * Math.PI * 2);
    const s = 0.55 + rnd() * 0.75;
    scl.set(s, s * (0.8 + rnd() * 0.35), s);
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
  const out: ThornbackSpawn[] = [];
  let guard = 0;
  while (out.length < count && guard < 80) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const dist = 20 + rnd() * 28;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * dist;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * dist;
    if (isOnSpawnPath(x, z, 1.35)) continue;
    if (distXZFromSpawn(x, z) < 14) continue;
    out.push({ x, z, yaw: rnd() * Math.PI * 2, seed: Math.floor(rnd() * 1e6) });
  }
  return out;
}