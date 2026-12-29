import { Matrix4, Euler, Quaternion, Vector3 } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  SURFACE_CAMERA_CLEAR_RADIUS,
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
  distXZFromSpawn,
} from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

export type FloraPlacementOpts = {
  seed: number;
  tier: GraphicsTierId;
  /** Share of instances forced into the 2–15 m ring around spawn (0–1). */
  nearSpawnFraction?: number;
};

function tierFloraScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.22;
  if (tier === "medium") return 1.14;
  return 1.05;
}

function sampleXZ(rnd: () => number, mode: "near" | "far"): { x: number; z: number } {
  if (mode === "near") {
    const ang = rnd() * Math.PI * 2;
    const r = SURFACE_CAMERA_CLEAR_RADIUS + 0.35 + rnd() * 12.65;
    return {
      x: SURFACE_SPAWN_X + Math.cos(ang) * r,
      z: SURFACE_SPAWN_Z + Math.sin(ang) * r,
    };
  }
  const x = SURFACE_SPAWN_X + (rnd() * 2 - 1) * 68;
  const z = SURFACE_SPAWN_Z + (rnd() * 2 - 1) * 68;
  return { x, z };
}

export function placeSurfaceFloraMatrices(
  count: number,
  opts: FloraPlacementOpts,
): Matrix4[] {
  const rnd = seededRandom(opts.seed);
  const scaleMul = tierFloraScale(opts.tier);
  const nearFrac = opts.nearSpawnFraction ?? 0.62;
  const nearCount = Math.round(count * nearFrac);
  const matrices: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const rot = new Euler();
  const quat = new Quaternion();
  const scale = new Vector3();

  const tryPlace = (mode: "near" | "far") => {
    const { x, z } = sampleXZ(rnd, mode);
    if (distXZFromSpawn(x, z) < SURFACE_CAMERA_CLEAR_RADIUS) return false;
    const y = surfaceTerrainHeight(x, z);
    const s = (1.05 + rnd() * 0.65) * scaleMul;
    rot.set(0, rnd() * Math.PI * 2, 0);
    pos.set(x, y, z);
    quat.setFromEuler(rot);
    scale.set(s, (1.02 + rnd() * 0.38) * scaleMul, s);
    tmp.compose(pos, quat, scale);
    matrices.push(tmp.clone());
    return true;
  };

  let placed = 0;
  let guard = 0;
  while (placed < nearCount && guard < nearCount * 40) {
    guard += 1;
    if (tryPlace("near")) placed += 1;
  }
  guard = 0;
  while (placed < count && guard < count * 40) {
    guard += 1;
    if (tryPlace("far")) placed += 1;
  }
  return matrices;
}