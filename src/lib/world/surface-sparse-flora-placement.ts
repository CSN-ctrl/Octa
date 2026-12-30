import { Matrix4, Euler, Quaternion, Vector3 } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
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

const OUTCROP_X = DEFAULT_GROUNDED_POSE.x + 9;
const OUTCROP_Z = DEFAULT_GROUNDED_POSE.z + 6;

function spawnTuftPatches(): { x: number; z: number; species: "grass" | "fern" }[] {
  const patches: { cx: number; cz: number; species: "grass" | "fern" }[] = [
    { cx: SURFACE_SPAWN_X + 3.5, cz: SURFACE_SPAWN_Z - 2.2, species: "grass" },
    { cx: SURFACE_SPAWN_X - 4, cz: SURFACE_SPAWN_Z - 3.5, species: "fern" },
    { cx: SURFACE_SPAWN_X + 1.5, cz: SURFACE_SPAWN_Z - 8.5, species: "grass" },
  ];
  const out: { x: number; z: number; species: "grass" | "fern" }[] = [];
  const rnd = seededRandom(52);
  for (const p of patches) {
    for (let i = 0; i < 6; i++) {
      out.push({
        x: p.cx + (rnd() - 0.5) * 2.4,
        z: p.cz + (rnd() - 0.5) * 2.4,
        species: p.species,
      });
    }
  }
  return out;
}

const SPAWN_READABILITY_SPOTS: { x: number; z: number; species: "grass" | "fern" }[] = [
  ...spawnTuftPatches(),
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
  { x: SURFACE_SPAWN_X - 3.2, z: SURFACE_SPAWN_Z - 6.8, species: "grass" },
  { x: SURFACE_SPAWN_X + 5.5, z: SURFACE_SPAWN_Z - 5.2, species: "fern" },
];

function pathEdgeSpots(): { x: number; z: number; species: "grass" | "fern" }[] {
  const spots: { x: number; z: number; species: "grass" | "fern" }[] = [];
  for (let i = 0; i < 14; i++) {
    const along = 1.2 + i * 1.85;
    const side = i % 2 === 0 ? 1.25 : -1.28;
    spots.push({
      x: SURFACE_SPAWN_X + side + (i % 3) * 0.15,
      z: SURFACE_SPAWN_Z - along,
      species: i % 3 === 0 ? "fern" : "grass",
    });
  }
  return spots;
}

function rockEdgeSpots(): { x: number; z: number; species: "grass" | "fern" }[] {
  const angles = [0.3, 1.2, 2.4, 3.5, 4.8, 5.6];
  return angles.map((a, i) => ({
    x: OUTCROP_X + Math.cos(a) * 2.6,
    z: OUTCROP_Z + Math.sin(a) * 2.5,
    species: (i % 2 === 0 ? "fern" : "grass") as "grass" | "fern",
  }));
}

function tierScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.24;
  if (tier === "medium") return 1.16;
  return 1.08;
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

/** Sparse tufts at path edges, tree bases, rock edges — readable near spawn. */
export function placeSparseAccentFloraMatrices(
  count: number,
  opts: SparseFloraOpts,
): Matrix4[] {
  const rnd = seededRandom(opts.seed);
  const scaleMul = tierScale(opts.tier);
  const matrices: Matrix4[] = [];

  const fixed = [...SPAWN_READABILITY_SPOTS, ...pathEdgeSpots(), ...rockEdgeSpots()];
  for (const spot of fixed) {
    if (spot.species !== opts.species) continue;
    matrices.push(
      composeMatrix(spot.x, spot.z, (1.14 + rnd() * 0.26) * scaleMul * 1.28, rnd() * Math.PI * 2),
    );
  }

  const tryPlace = (x: number, z: number, bias: number) => {
    if (distXZFromSpawn(x, z) < SURFACE_GROUND_COVER_MIN_RADIUS) return false;
    if (matrices.length >= 34 && distXZFromSpawn(x, z) > 22) return false;
    const s = (1.05 + rnd() * 0.55) * scaleMul * bias;
    matrices.push(composeMatrix(x, z, opts.species === "grass" ? s * 0.94 : s, rnd() * Math.PI * 2));
    return true;
  };

  let placed = matrices.length;
  let guard = 0;
  while (placed < count && guard < count * 80) {
    guard += 1;
    const mode = rnd();
    if (mode < 0.38) {
      const along = 2 + rnd() * 22;
      const across = (rnd() > 0.5 ? 1 : -1) * (1.0 + rnd() * 1.8);
      const x = SURFACE_SPAWN_X + across;
      const z = SURFACE_SPAWN_Z - along;
      if (tryPlace(x, z, 1.14)) placed += 1;
    } else if (mode < 0.58) {
      const ang = rnd() * Math.PI * 2;
      const r = 2.8 + rnd() * 14;
      const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
      const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
      if (tryPlace(x, z, 1.1)) placed += 1;
    } else if (opts.trees.length > 0) {
      const tree = opts.trees[Math.floor(rnd() * opts.trees.length)]!;
      const ang = rnd() * Math.PI * 2;
      const r = 1.5 + rnd() * 4.5;
      const x = tree.x + Math.cos(ang) * r;
      const z = tree.z + Math.sin(ang) * r;
      if (tryPlace(x, z, 1.06)) placed += 1;
    } else if (mode < 0.72) {
      const ang = rnd() * Math.PI * 2;
      const r = 2.2 + rnd() * 2.5;
      const x = OUTCROP_X + Math.cos(ang) * r;
      const z = OUTCROP_Z + Math.sin(ang) * r;
      if (tryPlace(x, z, 1.08)) placed += 1;
    } else if (
      tryPlace(SURFACE_SPAWN_X + (rnd() * 2 - 1) * 40, SURFACE_SPAWN_Z + (rnd() * 2 - 1) * 40, 1)
    ) {
      placed += 1;
    }
  }
  return matrices.slice(0, count);
}