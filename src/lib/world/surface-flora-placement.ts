import { Matrix4, Euler, Quaternion, Vector3 } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import {
  SURFACE_GROUND_COVER_MIN_RADIUS,
  SURFACE_SPAWN_X,
  SURFACE_SPAWN_Z,
  distXZFromSpawn,
} from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

export type FloraPlacementOpts = {
  seed: number;
  tier: GraphicsTierId;
  /** Share of instances in the carpet ring 0.6–3 m (0–1). */
  intimateSpawnFraction?: number;
  /** Share of instances in the wider 0.6–15 m ring (0–1). */
  nearSpawnFraction?: number;
  /** Narrower blade cards on high tier to reduce night overlap. */
  species?: "grass" | "fern";
};

function tierFloraScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.02;
  if (tier === "medium") return 1.12;
  return 1.05;
}

function tierBladeWidthScale(tier: GraphicsTierId, species: "grass" | "fern"): number {
  if (tier !== "high") return 1;
  return species === "grass" ? 0.72 : 0.82;
}

/** Bias toward inner radius so close-up downward views read as a carpet. */
function sampleGroundCoverXZ(
  rnd: () => number,
  minR: number,
  maxR: number,
): { x: number; z: number } {
  const ang = rnd() * Math.PI * 2;
  const t = Math.pow(rnd(), 0.58);
  const r = minR + t * (maxR - minR);
  return {
    x: SURFACE_SPAWN_X + Math.cos(ang) * r,
    z: SURFACE_SPAWN_Z + Math.sin(ang) * r,
  };
}

function sampleFarXZ(rnd: () => number): { x: number; z: number } {
  const x = SURFACE_SPAWN_X + (rnd() * 2 - 1) * 68;
  const z = SURFACE_SPAWN_Z + (rnd() * 2 - 1) * 68;
  return { x, z };
}

function densityTaperScale(dist: number): number {
  if (dist <= SURFACE_GROUND_COVER_MIN_RADIUS) return 0.5;
  if (dist >= 3.25) return 1;
  const t = (dist - SURFACE_GROUND_COVER_MIN_RADIUS) / (3.25 - SURFACE_GROUND_COVER_MIN_RADIUS);
  return 0.52 + t * 0.48;
}

export function placeSurfaceFloraMatrices(
  count: number,
  opts: FloraPlacementOpts,
): Matrix4[] {
  const rnd = seededRandom(opts.seed);
  const species = opts.species ?? "grass";
  const scaleMul = tierFloraScale(opts.tier);
  const widthMul = tierBladeWidthScale(opts.tier, species);
  const intimateFrac = opts.intimateSpawnFraction ?? 0.24;
  const nearFrac = opts.nearSpawnFraction ?? 0.52;
  const intimateCount = Math.round(count * intimateFrac);
  const nearCount = Math.round(count * nearFrac);
  const matrices: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const rot = new Euler();
  const quat = new Quaternion();
  const scale = new Vector3();

  const placeAt = (x: number, z: number) => {
    const dist = distXZFromSpawn(x, z);
    if (dist < SURFACE_GROUND_COVER_MIN_RADIUS) return false;
    const y = surfaceTerrainHeight(x, z);
    const taper = densityTaperScale(dist);
    const s = (0.92 + rnd() * 0.58) * scaleMul * taper;
    rot.set(0, rnd() * Math.PI * 2, 0);
    pos.set(x, y, z);
    quat.setFromEuler(rot);
    const w = widthMul * (species === "grass" ? 0.94 : 1);
    scale.set(s * w, (0.98 + rnd() * 0.34) * scaleMul * taper, s * w);
    tmp.compose(pos, quat, scale);
    matrices.push(tmp.clone());
    return true;
  };

  let placed = 0;
  let guard = 0;
  while (placed < intimateCount && guard < intimateCount * 50) {
    guard += 1;
    const { x, z } = sampleGroundCoverXZ(rnd, SURFACE_GROUND_COVER_MIN_RADIUS, 3);
    if (placeAt(x, z)) placed += 1;
  }
  guard = 0;
  while (placed < intimateCount + nearCount && guard < nearCount * 50) {
    guard += 1;
    const { x, z } = sampleGroundCoverXZ(rnd, SURFACE_GROUND_COVER_MIN_RADIUS, 15);
    if (placeAt(x, z)) placed += 1;
  }
  guard = 0;
  while (placed < count && guard < count * 50) {
    guard += 1;
    const { x, z } = sampleFarXZ(rnd);
    if (distXZFromSpawn(x, z) < SURFACE_GROUND_COVER_MIN_RADIUS) continue;
    if (placeAt(x, z)) placed += 1;
  }
  return matrices;
}