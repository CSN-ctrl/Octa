import { Matrix4, Vector3 } from "three";
import { matrixOnSurface, plotPositionVec, surfacePointNearPlot } from "@/lib/planet-hud/plot-surface";
import type { SamplePlotRecord } from "@/lib/planet-hud/types";

const VEG_CLUSTER_RADIUS = 1.5;
const BUILDING_EXCLUSION_RADIUS = 0.68;

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function plotSeed(plotId: string): number {
  let h = 0;
  for (let i = 0; i < plotId.length; i++) {
    h = (Math.imul(31, h) + plotId.charCodeAt(i)) | 0;
  }
  return h >>> 0;
}

export type VegetationKind = "tree" | "grass";

const TREE_SCALE = 0.045;
const GRASS_SCALE = 0.11;

/**
 * Deterministic instance matrices for trees or grass around a focused plot.
 */
export function scatterVegetationMatrices(
  plot: SamplePlotRecord,
  kind: VegetationKind,
  count: number,
): Matrix4[] {
  if (count <= 0) return [];
  const rng = mulberry32(plotSeed(plot.id) ^ (kind === "grass" ? 0x9e3779b9 : 0x7f4a7c15));
  const matrices: Matrix4[] = [];
  const center = plotPositionVec(plot, new Vector3());
  const pos = new Vector3();
  const normal = new Vector3();
  let guard = 0;

  while (matrices.length < count && guard < count * 40) {
    guard += 1;
    const angle = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * VEG_CLUSTER_RADIUS;
    if (r < BUILDING_EXCLUSION_RADIUS) continue;
    surfacePointNearPlot(plot, Math.cos(angle) * r, Math.sin(angle) * r, pos);
    if (pos.distanceTo(center) > VEG_CLUSTER_RADIUS + 0.05) continue;
    normal.copy(pos).normalize();
    const scale = kind === "tree" ? TREE_SCALE * (0.85 + rng() * 0.35) : GRASS_SCALE * (0.75 + rng() * 0.5);
    const yaw = rng() * Math.PI * 2;
    matrices.push(matrixOnSurface(pos, normal, scale, yaw, new Matrix4()));
  }

  return matrices;
}