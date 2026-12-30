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

function tierScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.1;
  if (tier === "medium") return 1.05;
  return 1;
}

/** Sparse tufts at path edges, under canopies — not a uniform carpet. */
export function placeSparseAccentFloraMatrices(
  count: number,
  opts: SparseFloraOpts,
): Matrix4[] {
  const rnd = seededRandom(opts.seed);
  const scaleMul = tierScale(opts.tier);
  const matrices: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const rot = new Euler();
  const quat = new Quaternion();
  const scale = new Vector3();

  const placeAt = (x: number, z: number, bias: number) => {
    if (distXZFromSpawn(x, z) < SURFACE_GROUND_COVER_MIN_RADIUS) return false;
    const y = surfaceTerrainHeight(x, z);
    const s = (0.85 + rnd() * 0.45) * scaleMul * bias;
    rot.set(0, rnd() * Math.PI * 2, 0);
    pos.set(x, y, z);
    quat.setFromEuler(rot);
    const w = opts.species === "grass" ? 0.82 : 1;
    scale.set(s * w, s * 1.05, s * w);
    tmp.compose(pos, quat, scale);
    matrices.push(tmp.clone());
    return true;
  };

  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 80) {
    guard += 1;
    const mode = rnd();
    if (mode < 0.42) {
      const ang = rnd() * Math.PI * 2;
      const r = 2.8 + rnd() * 14;
      const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
      const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
      if (placeAt(x, z, 1)) placed += 1;
    } else if (opts.trees.length > 0) {
      const tree = opts.trees[Math.floor(rnd() * opts.trees.length)]!;
      const ang = rnd() * Math.PI * 2;
      const r = 1.2 + rnd() * 3.4;
      const x = tree.x + Math.cos(ang) * r;
      const z = tree.z + Math.sin(ang) * r;
      if (placeAt(x, z, 0.92)) placed += 1;
    } else if (placeAt(SURFACE_SPAWN_X + (rnd() * 2 - 1) * 40, SURFACE_SPAWN_Z + (rnd() * 2 - 1) * 40, 1)) {
      placed += 1;
    }
  }
  return matrices;
}