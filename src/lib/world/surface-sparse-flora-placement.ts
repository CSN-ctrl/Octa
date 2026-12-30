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
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";

export type SparseFloraOpts = {
  seed: number;
  tier: GraphicsTierId;
  species: "grass" | "fern";
  trees: TreePlacement[];
};

const SPAWN_READABILITY_SPOTS: { x: number; z: number; species: "grass" | "fern" }[] = [
  { x: SURFACE_SPAWN_X + 2.2, z: SURFACE_SPAWN_Z + 1.4, species: "grass" },
  { x: SURFACE_SPAWN_X - 2.5, z: SURFACE_SPAWN_Z + 2.1, species: "grass" },
  { x: SURFACE_SPAWN_X + 3.1, z: SURFACE_SPAWN_Z - 1.8, species: "fern" },
  { x: SURFACE_SPAWN_X - 1.6, z: SURFACE_SPAWN_Z - 2.4, species: "fern" },
  { x: SURFACE_SPAWN_X + 4.8, z: SURFACE_SPAWN_Z + 3.2, species: "grass" },
  { x: SURFACE_SPAWN_X - 4.2, z: SURFACE_SPAWN_Z + 3.8, species: "grass" },
  { x: SURFACE_SPAWN_X + 2.8, z: SURFACE_SPAWN_Z + 5.5, species: "fern" },
  { x: SURFACE_SPAWN_X + 6.2, z: SURFACE_SPAWN_Z - 0.5, species: "grass" },
  { x: SURFACE_SPAWN_X - 5.5, z: SURFACE_SPAWN_Z - 1.2, species: "fern" },
  { x: SURFACE_SPAWN_X + 1.2, z: SURFACE_SPAWN_Z - 4.5, species: "grass" },
];

function tierScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.22;
  if (tier === "medium") return 1.14;
  return 1.05;
}

function composeMatrix(x: number, z: number, scale: number, yaw: number): Matrix4 {
  const y = surfaceTerrainHeight(x, z);
  const tmp = new Matrix4();
  const pos = new Vector3(x, y, z);
  const rot = new Euler(0, yaw, 0);
  const quat = new Quaternion().setFromEuler(rot);
  const s = new Vector3(scale, scale * 1.08, scale);
  tmp.compose(pos, quat, s);
  return tmp.clone();
}

/** Sparse tufts at path edges, under canopies — not a uniform carpet. */
export function placeSparseAccentFloraMatrices(
  count: number,
  opts: SparseFloraOpts,
): Matrix4[] {
  const rnd = seededRandom(opts.seed);
  const scaleMul = tierScale(opts.tier);
  const matrices: Matrix4[] = [];

  for (const spot of SPAWN_READABILITY_SPOTS) {
    if (spot.species !== opts.species) continue;
    matrices.push(
      composeMatrix(spot.x, spot.z, (1.05 + rnd() * 0.2) * scaleMul * 1.15, rnd() * Math.PI * 2),
    );
  }

  const tryPlace = (x: number, z: number, bias: number) => {
    if (distXZFromSpawn(x, z) < SURFACE_GROUND_COVER_MIN_RADIUS) return false;
    const s = (1.0 + rnd() * 0.5) * scaleMul * bias;
    matrices.push(composeMatrix(x, z, opts.species === "grass" ? s * 0.92 : s, rnd() * Math.PI * 2));
    return true;
  };

  let placed = matrices.length;
  let guard = 0;
  while (placed < count && guard < count * 80) {
    guard += 1;
    const mode = rnd();
    if (mode < 0.42) {
      const ang = rnd() * Math.PI * 2;
      const r = 2.5 + rnd() * 16;
      const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
      const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
      if (tryPlace(x, z, 1.12)) placed += 1;
    } else if (opts.trees.length > 0) {
      const tree = opts.trees[Math.floor(rnd() * opts.trees.length)]!;
      const ang = rnd() * Math.PI * 2;
      const r = 1.4 + rnd() * 4.2;
      const x = tree.x + Math.cos(ang) * r;
      const z = tree.z + Math.sin(ang) * r;
      if (tryPlace(x, z, 1.05)) placed += 1;
    } else if (
      tryPlace(SURFACE_SPAWN_X + (rnd() * 2 - 1) * 40, SURFACE_SPAWN_Z + (rnd() * 2 - 1) * 40, 1)
    ) {
      placed += 1;
    }
  }
  return matrices.slice(0, count);
}