import { Matrix4, Quaternion, Vector3 } from "three";
import type { SamplePlotRecord } from "@/lib/planet-hud/types";
import { quaternionFromUpToNormal } from "@/lib/planet-hud/quaternion";

const scratchPos = new Vector3();
const scratchNormal = new Vector3();
const scratchTangent = new Vector3();
const scratchBitangent = new Vector3();

export function plotPositionVec(plot: SamplePlotRecord, target = scratchPos): Vector3 {
  return target.set(...plot.surfacePosition);
}

export function plotNormalVec(plot: SamplePlotRecord, target = scratchNormal): Vector3 {
  return target.set(...plot.surfaceNormal).normalize();
}

export function plotOrientationQuaternion(plot: SamplePlotRecord): Quaternion {
  const n = plot.surfaceNormal;
  return quaternionFromUpToNormal(n[0], n[1], n[2]);
}

/** Tangent frame on the sphere at a plot (normal = local "up"). */
export function plotTangentFrame(plot: SamplePlotRecord) {
  const normal = plotNormalVec(plot, new Vector3());
  const tangent = new Vector3().crossVectors(normal, new Vector3(0, 1, 0));
  if (tangent.lengthSq() < 1e-8) {
    tangent.set(1, 0, 0);
  } else {
    tangent.normalize();
  }
  const bitangent = new Vector3().crossVectors(normal, tangent).normalize();
  return { normal, tangent, bitangent };
}

/**
 * Place a point on the planet shell by offsetting in the plot tangent plane, then re-normalizing.
 */
export function surfacePointNearPlot(
  plot: SamplePlotRecord,
  tangentOffsetX: number,
  tangentOffsetY: number,
  target = new Vector3(),
): Vector3 {
  const { normal, tangent, bitangent } = plotTangentFrame(plot);
  const base = plotPositionVec(plot, new Vector3());
  const candidate = base
    .clone()
    .addScaledVector(tangent, tangentOffsetX)
    .addScaledVector(bitangent, tangentOffsetY);
  const radius = base.length();
  return target.copy(candidate).normalize().multiplyScalar(radius);
}

export function matrixOnSurface(
  position: Vector3,
  normal: Vector3,
  uniformScale: number,
  yawRadians = 0,
  target = new Matrix4(),
): Matrix4 {
  const q = quaternionFromUpToNormal(normal.x, normal.y, normal.z);
  if (yawRadians !== 0) {
    const yawQ = new Quaternion().setFromAxisAngle(normal, yawRadians);
    q.premultiply(yawQ);
  }
  const scale = new Vector3(uniformScale, uniformScale, uniformScale);
  target.compose(position, q, scale);
  return target;
}