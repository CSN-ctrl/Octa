import { BufferGeometry, Shape, ShapeGeometry } from "three";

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

/** Jagged silhouette in XY — for camera-attached horizon band (faces +Z). */
export function buildHorizonRidgelineScreenProfile(
  width = 1,
  peakY = 0.42,
): BufferGeometry {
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
  shape.lineTo(width * 0.5, -0.08);
  shape.lineTo(-width * 0.5, -0.08);
  shape.closePath();
  return new ShapeGeometry(shape, 18);
}