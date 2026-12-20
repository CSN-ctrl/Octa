import {
  displacementFromHeightSample,
  latLonToUv,
  normalFromLatLon,
  positionOnSphere,
  radialDistanceForHeightSample,
  type DisplacementParams,
} from "@/lib/planet-hud/geodesy";

export type HeightmapSampler = {
  width: number;
  height: number;
  seaLevel: number;
  params: DisplacementParams;
  elevationAtUv: (u: number, v: number) => number;
  elevationAtLatLon: (latDeg: number, lonDeg: number) => number;
  isLandAtLatLon: (latDeg: number, lonDeg: number, margin?: number) => boolean;
  surfaceAtLatLon: (latDeg: number, lonDeg: number) => {
    position: [number, number, number];
    normal: [number, number, number];
  };
  maxSlopeAtLatLon: (latDeg: number, lonDeg: number, deltaDeg?: number) => number;
};

function bilinearSampleLuminance(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  u: number,
  v: number,
): number {
  const x = u * (width - 1);
  const y = v * (height - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;

  const sample = (px: number, py: number) => {
    const i = (py * width + px) * 4;
    return data[i] / 255;
  };

  const a = sample(x0, y0);
  const b = sample(x1, y0);
  const c = sample(x0, y1);
  const d = sample(x1, y1);
  return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
}

/** Decode RGBA height pixels (L channel stored in R) into a CPU sampler. */
export function createHeightmapSamplerFromRgba(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  params: DisplacementParams,
): HeightmapSampler {
  const seaLevel = params.seaLevel;

  const elevationAtUv = (u: number, v: number) =>
    bilinearSampleLuminance(data, width, height, u, v);

  const elevationAtLatLon = (latDeg: number, lonDeg: number) => {
    const { u, v } = latLonToUv(latDeg, lonDeg);
    return elevationAtUv(u, v);
  };

  const isLandAtLatLon = (latDeg: number, lonDeg: number, margin = 0) =>
    elevationAtLatLon(latDeg, lonDeg) > seaLevel + margin;

  const surfaceAtLatLon = (latDeg: number, lonDeg: number) => {
    const elev = elevationAtLatLon(latDeg, lonDeg);
    const r = radialDistanceForHeightSample(elev, params);
    const normal = normalFromLatLon(latDeg, lonDeg);
    const position = positionOnSphere(latDeg, lonDeg, r);
    return { position, normal };
  };

  const maxSlopeAtLatLon = (latDeg: number, lonDeg: number, deltaDeg = 0.35) => {
    const center = elevationAtLatLon(latDeg, lonDeg);
    const probes = [
      [latDeg + deltaDeg, lonDeg],
      [latDeg - deltaDeg, lonDeg],
      [latDeg, lonDeg + deltaDeg],
      [latDeg, lonDeg - deltaDeg],
    ] as const;
    let maxDiff = 0;
    for (const [la, lo] of probes) {
      maxDiff = Math.max(maxDiff, Math.abs(elevationAtLatLon(la, lo) - center));
    }
    return maxDiff;
  };

  return {
    width,
    height,
    seaLevel,
    params,
    elevationAtUv,
    elevationAtLatLon,
    isLandAtLatLon,
    surfaceAtLatLon,
    maxSlopeAtLatLon,
  };
}

/** Decode heightmap PNG into a CPU sampler (RGBA ImageData; L channel in R). */
export function createHeightmapSamplerFromImageData(
  imageData: ImageData,
  params: DisplacementParams,
): HeightmapSampler {
  return createHeightmapSamplerFromRgba(imageData.data, imageData.width, imageData.height, params);
}

export async function loadHeightmapSamplerFromUrl(
  url: string,
  params: DisplacementParams,
): Promise<HeightmapSampler> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load heightmap: ${url}`));
    img.src = url;
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas unavailable for heightmap decode");
  }
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return createHeightmapSamplerFromImageData(imageData, params);
}

/** Displace a unit-sphere vertex using the same formula as the rendered globe mesh. */
export function displaceUnitSphereVertex(
  x: number,
  y: number,
  z: number,
  sampler: HeightmapSampler,
): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  const nx = x / len;
  const ny = y / len;
  const nz = z / len;
  const latDeg = (Math.asin(Math.max(-1, Math.min(1, ny))) * 180) / Math.PI;
  const lonDeg = (Math.atan2(nx, nz) * 180) / Math.PI;
  const elev = sampler.elevationAtLatLon(latDeg, lonDeg);
  const r = radialDistanceForHeightSample(elev, sampler.params);
  return [nx * r, ny * r, nz * r];
}

export { displacementFromHeightSample };