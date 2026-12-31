import {
  BufferAttribute,
  BufferGeometry,
  Shape,
  ShapeGeometry,
} from "three";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

/** Low jagged horizon silhouette — dark ridgeline strip (not volumetric cones). */
export function buildHorizonRidgelineStrip(width = 200, peakY = 16): BufferGeometry {
  const peaks: [number, number][] = [
    [-width * 0.5, 0],
    [-width * 0.38, peakY * 0.55],
    [-width * 0.28, peakY * 0.35],
    [-width * 0.18, peakY * 0.92],
    [-width * 0.1, peakY * 0.42],
    [-width * 0.02, peakY * 0.78],
    [width * 0.06, peakY * 0.38],
    [width * 0.14, peakY * 0.88],
    [width * 0.22, peakY * 0.48],
    [width * 0.32, peakY * 0.72],
    [width * 0.4, peakY * 0.36],
    [width * 0.48, peakY * 0.82],
    [width * 0.5, 0],
  ];
  const shape = new Shape();
  shape.moveTo(peaks[0]![0], peaks[0]![1]);
  for (let i = 1; i < peaks.length; i++) {
    shape.lineTo(peaks[i]![0], peaks[i]![1]);
  }
  shape.lineTo(width * 0.5, -0.4);
  shape.lineTo(-width * 0.5, -0.4);
  shape.closePath();
  const geo = new ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 0);
  return geo;
}

/** Soft rolling silhouette in XY — camera-attached horizon band (faces +Z). */
export function buildHorizonRidgelineScreenProfile(
  width = 1,
  peakY = 0.42,
): BufferGeometry {
  const segments = 72;
  const peaks: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = -width * 0.5 + t * width;
    const wave =
      Math.sin(t * Math.PI * 2.15 + 0.2) * 0.18 +
      Math.sin(t * Math.PI * 5.4 + 0.55) * 0.1 +
      Math.sin(t * Math.PI * 9.1) * 0.05;
    const base = 0.28 + 0.22 * Math.sin(t * Math.PI);
    const y = peakY * Math.max(0.06, base + wave);
    peaks.push([x, y]);
  }
  const shape = new Shape();
  shape.moveTo(peaks[0]![0], peaks[0]![1]);
  for (let i = 1; i < peaks.length; i++) {
    shape.lineTo(peaks[i]![0], peaks[i]![1]);
  }
  shape.lineTo(width * 0.5, -0.12);
  shape.lineTo(-width * 0.5, -0.12);
  shape.closePath();
  return new ShapeGeometry(shape, segments);
}

function triWave(ang: number, freq: number): number {
  const x = (ang * freq) / (Math.PI * 2);
  return 2 * Math.abs(2 * (x - Math.floor(x + 0.5))) - 1;
}

/** Inward-facing world-space mountain wall on a ring (faceted jagged silhouette). */
export function buildDistantMountainRingGeometry(
  radius = 140,
  radialSegments = 96,
  heightMin = 3.5,
  heightMax = 6.5,
): BufferGeometry {
  const cx = SURFACE_SPAWN_X;
  const cz = SURFACE_SPAWN_Z;
  const verts = (radialSegments + 1) * 2;
  const positions = new Float32Array(verts * 3);
  const normals = new Float32Array(verts * 3);
  const indices: number[] = [];

  const bandSpan = Math.max(0.01, heightMax - heightMin);

  for (let i = 0; i <= radialSegments; i++) {
    const t = i / radialSegments;
    const ang = t * Math.PI * 2;
    const jagged =
      triWave(ang, 13) * 0.34 +
      triWave(ang, 27) * 0.22 +
      triWave(ang, 47) * 0.14 +
      triWave(ang + 0.9, 71) * 0.09;
    const bucket = Math.floor(t * 8);
    const facet = ((bucket * 11 + 5) % 8) / 7;
    const hNorm = Math.min(1, Math.max(0, 0.22 + jagged * 0.38 + facet * 0.38));
    const basePeakH = heightMin + bandSpan * hNorm;
    const topRipple =
      triWave(ang, 9) * 0.42 +
      triWave(ang, 17) * 0.28 +
      triWave(ang, 29) * 0.18 +
      triWave(ang + 1.1, 43) * 0.1;
    const rippleNorm = topRipple * 0.5 + 0.5;
    const peakH = basePeakH + (rippleNorm - 0.5) * bandSpan * 0.4;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const x = cx + cos * radius;
    const z = cz + sin * radius;
    const baseY = surfaceTerrainHeight(x, z) - 0.15;
    const bot = i * 2;
    const top = i * 2 + 1;
    positions[bot * 3] = x;
    positions[bot * 3 + 1] = baseY;
    positions[bot * 3 + 2] = z;
    positions[top * 3] = x;
    positions[top * 3 + 1] = baseY + peakH;
    positions[top * 3 + 2] = z;
    const nx = -cos;
    const nz = -sin;
    normals[bot * 3] = nx;
    normals[bot * 3 + 1] = 0;
    normals[bot * 3 + 2] = nz;
    normals[top * 3] = nx;
    normals[top * 3 + 1] = 0;
    normals[top * 3 + 2] = nz;
  }

  for (let i = 0; i < radialSegments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d, a, d, c);
  }

  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("normal", new BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}