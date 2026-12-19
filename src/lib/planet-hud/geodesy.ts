/**
 * Shared equirectangular mapping and displacement math for CPU sampling and GPU mesh displacement.
 */

export type HeightParams = {
  seaLevel: number;
  planetRadius: number;
  displacementScale: number;
};

/** Equirectangular (lat °N, lon °E) → normalized UV in [0, 1]. */
export function latLonToUv(latDeg: number, lonDeg: number): { u: number; v: number } {
  const lonWrapped = ((lonDeg + 180) % 360 + 360) % 360 - 180;
  const u = (lonWrapped + 180) / 360;
  const v = (90 - latDeg) / 180;
  return { u, v };
}

export function uvToLatLon(u: number, v: number): { latDeg: number; lonDeg: number } {
  const lonDeg = u * 360 - 180;
  const latDeg = 90 - v * 180;
  return { latDeg, lonDeg };
}

export function elevationToDisplacement(
  elevationNormalized: number,
  params: Pick<HeightParams, "seaLevel" | "displacementScale">,
): number {
  return params.displacementScale * (elevationNormalized - params.seaLevel);
}

export function radialDistanceForElevation(
  elevationNormalized: number,
  params: HeightParams,
): number {
  return params.planetRadius + elevationToDisplacement(elevationNormalized, params);
}

/** Unit sphere normal from geographic coordinates (Y = north pole). */
export function normalFromLatLon(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  const x = cosLat * Math.sin(lon);
  const y = Math.sin(lat);
  const z = cosLat * Math.cos(lon);
  return [x, y, z];
}

export function positionOnSphere(
  latDeg: number,
  lonDeg: number,
  radius: number,
): [number, number, number] {
  const [x, y, z] = normalFromLatLon(latDeg, lonDeg);
  return [x * radius, y * radius, z * radius];
}