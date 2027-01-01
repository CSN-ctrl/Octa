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
import { isOnSpawnPath, pathWanderX } from "@/lib/world/surface-path-utils";

export type SparseFloraOpts = {
  seed: number;
  tier: GraphicsTierId;
  species: "grass" | "fern";
  trees: TreePlacement[];
};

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

const OUTCROP_ALONG = 17;
const OUTCROP_X = DEFAULT_GROUNDED_POSE.x + pathWanderX(OUTCROP_ALONG) + 8.2;
const OUTCROP_Z = DEFAULT_GROUNDED_POSE.z - OUTCROP_ALONG;

function pathEdgeSpots(): { x: number; z: number; species: "grass" | "fern" }[] {
  const spots: { x: number; z: number; species: "grass" | "fern" }[] = [];
  for (let i = 0; i < 34; i++) {
    const along = 0.6 + i * 1.75;
    const wander = pathWanderX(along);
    spots.push({
      x: SURFACE_SPAWN_X + wander + 1.38,
      z: SURFACE_SPAWN_Z - along,
      species: "grass",
    });
    spots.push({
      x: SURFACE_SPAWN_X + wander - 1.38,
      z: SURFACE_SPAWN_Z - along,
      species: "grass",
    });
  }
  return spots;
}

function framingTreeBaseSpots(): { x: number; z: number; species: "grass" | "fern" }[] {
  const bases = [
    { x: SURFACE_SPAWN_X - 11, z: SURFACE_SPAWN_Z - 6 },
    { x: SURFACE_SPAWN_X + 13, z: SURFACE_SPAWN_Z - 5 },
    { x: SURFACE_SPAWN_X - 9, z: SURFACE_SPAWN_Z - 14 },
    { x: SURFACE_SPAWN_X + 10, z: SURFACE_SPAWN_Z - 16 },
  ];
  const out: { x: number; z: number; species: "grass" | "fern" }[] = [];
  const rnd = seededRandom(91);
  for (const b of bases) {
    for (let i = 0; i < 14; i++) {
      const ang = (i / 7) * Math.PI * 2 + rnd();
      const rad = 1.1 + rnd() * 1.35;
      out.push({
        x: b.x + Math.cos(ang) * rad,
        z: b.z + Math.sin(ang) * rad,
        species: i % 2 === 0 ? "grass" : "fern",
      });
    }
  }
  return out;
}

function rockEdgeSpots(): { x: number; z: number; species: "grass" | "fern" }[] {
  const angles = [0.3, 1.2, 2.4, 3.5, 4.8, 5.6];
  const out = angles.map((a, i) => ({
    x: OUTCROP_X + Math.cos(a) * 2.6,
    z: OUTCROP_Z + Math.sin(a) * 2.5,
    species: (i % 2 === 0 ? "fern" : "grass") as "grass" | "fern",
  }));
  const heroRocks: [number, number][] = [
    [SURFACE_SPAWN_X - 5.2, SURFACE_SPAWN_Z - 4.2],
    [SURFACE_SPAWN_X + 4.8, SURFACE_SPAWN_Z - 3.6],
    [SURFACE_SPAWN_X - 2.4, SURFACE_SPAWN_Z - 7.5],
  ];
  for (const [rx, rz] of heroRocks) {
    for (let i = 0; i < 2; i++) {
      out.push({
        x: rx + (i === 0 ? 1.1 : -0.9),
        z: rz + (i === 0 ? 0.4 : -0.5),
        species: i === 0 ? "grass" : "fern",
      });
    }
  }
  return out;
}

function tierScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.24;
  if (tier === "medium") return 1.18;
  return 1.06;
}

function tierFarFieldCap(tier: GraphicsTierId): { countCap: number; distM: number } {
  if (tier === "high") return { countCap: 160, distM: 52 };
  if (tier === "medium") return { countCap: 132, distM: 46 };
  return { countCap: 88, distM: 28 };
}

function composeMatrix(x: number, z: number, scale: number, yaw: number): Matrix4 {
  const y = surfaceTerrainHeight(x, z);
  const tmp = new Matrix4();
  const pos = new Vector3(x, y, z);
  const rot = new Euler(0, yaw, 0);
  const quat = new Quaternion().setFromEuler(rot);
  const sy = scale * (1.02 + (scale % 0.17) * 0.08);
  const s = new Vector3(scale, sy, scale);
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

  const fixed = [
    ...SPAWN_READABILITY_SPOTS,
    ...pathEdgeSpots(),
    ...framingTreeBaseSpots(),
    ...rockEdgeSpots(),
  ];
  for (const spot of fixed) {
    if (spot.species !== opts.species) continue;
    if (isOnSpawnPath(spot.x, spot.z)) continue;
    matrices.push(
      composeMatrix(
        spot.x,
        spot.z,
        (0.92 + rnd() * 0.22) * scaleMul * (spot.species === "grass" ? 1.32 : 1.22),
        rnd() * Math.PI * 2,
      ),
    );
  }

  const tryPlace = (x: number, z: number, bias: number) => {
    if (isOnSpawnPath(x, z)) return false;
    if (opts.species === "fern" && opts.tier === "high" && distXZFromSpawn(x, z) < 36) return false;
    if (distXZFromSpawn(x, z) < SURFACE_GROUND_COVER_MIN_RADIUS) return false;
    const { countCap, distM } = tierFarFieldCap(opts.tier);
    if (matrices.length >= countCap && distXZFromSpawn(x, z) > distM) return false;
    const heightM = 0.3 + rnd() * 0.7;
    let s = (0.34 + heightM * 0.58) * scaleMul * bias;
    if (opts.species === "grass" && distXZFromSpawn(x, z) < 12) {
      s *= 1.22 + rnd() * 0.18;
    }
    matrices.push(composeMatrix(x, z, opts.species === "grass" ? s * 0.96 : s * 1.04, rnd() * Math.PI * 2));
    return true;
  };

  let placed = matrices.length;
  let guard = 0;
  while (placed < count && guard < count * 80) {
    guard += 1;
    const mode = rnd();
    if (mode < 0.38) {
      const along = 2 + rnd() * 22;
      const wander = pathWanderX(along);
      const side = rnd() > 0.5 ? 1 : -1;
      const x = SURFACE_SPAWN_X + wander + side * (1.22 + rnd() * 0.75);
      const z = SURFACE_SPAWN_Z - along;
      if (tryPlace(x, z, 1.14)) placed += 1;
    } else if (mode < 0.58) {
      const ang = rnd() * Math.PI * 2;
      const rMin = opts.tier === "low" ? 2.8 : 4.5;
      const rMax = opts.tier === "low" ? 14 : opts.tier === "medium" ? 38 : 44;
      const r = rMin + rnd() * (rMax - rMin);
      const x = SURFACE_SPAWN_X + Math.cos(ang) * r;
      const z = SURFACE_SPAWN_Z + Math.sin(ang) * r;
      if (tryPlace(x, z, opts.tier === "medium" ? 1.12 : 1.1)) placed += 1;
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
  const fixedForSpecies = fixed.filter((s) => s.species === opts.species).length;
  const keep = Math.max(count, fixedForSpecies);
  return matrices.slice(0, keep);
}