import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";
import type {
  PermitTierId,
  PlanetHudManifest,
  PlotActivationStatus,
  SamplePlotRecord,
  Wave1ModelId,
} from "@/lib/planet-hud/types";

const BUILDING_ROTATION: Wave1ModelId[] = [
  "yurt",
  "corral",
  "granary",
  "tannery",
  "forge",
  "barracks",
  "palisade",
  "waystation",
];

/**
 * Build preview plot records from manifest v1.2.0 `samplePlots` (authoritative lat/lon/name).
 */
export function samplePlotsFromManifest(manifest: PlanetHudManifest): SamplePlotRecord[] {
  const tierCycle: PermitTierId[] = ["freedman", "artisan", "bagatur"];
  const statusCycle: PlotActivationStatus[] = [
    "held-activated",
    "held-unactivated",
    "available",
  ];

  const plots = manifest.samplePlots.map((p, idx) => {
    if (!p.isLand) {
      throw new Error(`Manifest sample plot ${p.id} is not on land`);
    }
    const buildingId =
      idx % 3 === 2 ? null : BUILDING_ROTATION[idx % BUILDING_ROTATION.length];

    return {
      id: p.id,
      regionName: p.name,
      latDeg: p.lat,
      lonDeg: p.lon,
      surfacePosition: p.position,
      surfaceNormal: p.normal,
      status: statusCycle[idx % statusCycle.length],
      permitTier: tierCycle[idx % tierCycle.length],
      buildingId,
    };
  });

  if (plots.length < 12) {
    throw new Error(`Expected at least 12 manifest sample plots, got ${plots.length}`);
  }

  return plots;
}

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function minAngularDistanceDeg(
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number,
): number {
  const dLat = aLat - bLat;
  let dLon = aLon - bLon;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  return Math.hypot(dLat, dLon);
}

export type GenerateSamplePlotsOptions = {
  targetCount?: number;
  seed?: number;
  minSeparationDeg?: number;
  landMargin?: number;
  maxSlope?: number;
};

/** Procedural land plot placement (tests / legacy); production uses `samplePlotsFromManifest`. */
export function generateSamplePlots(
  sampler: HeightmapSampler,
  options: GenerateSamplePlotsOptions = {},
): SamplePlotRecord[] {
  const {
    targetCount = 14,
    seed = 20260901,
    minSeparationDeg = 9,
    landMargin = 0.025,
    maxSlope = 0.07,
  } = options;

  const rng = mulberry32(seed);
  const plots: SamplePlotRecord[] = [];
  const tierCycle: PermitTierId[] = ["freedman", "artisan", "bagatur"];
  const statusCycle: PlotActivationStatus[] = [
    "held-activated",
    "held-unactivated",
    "available",
  ];

  let attempts = 0;
  const maxAttempts = 80_000;

  while (plots.length < targetCount && attempts < maxAttempts) {
    attempts += 1;
    const latDeg = -55 + rng() * 110;
    const lonDeg = -180 + rng() * 360;

    if (!sampler.isLandAtLatLon(latDeg, lonDeg, landMargin)) continue;
    if (sampler.maxSlopeAtLatLon(latDeg, lonDeg) > maxSlope) continue;

    const tooClose = plots.some(
      (p) => minAngularDistanceDeg(latDeg, lonDeg, p.latDeg, p.lonDeg) < minSeparationDeg,
    );
    if (tooClose) continue;

    const idx = plots.length;
    const buildingId =
      idx % 3 === 2 ? null : BUILDING_ROTATION[idx % BUILDING_ROTATION.length];

    const { position, normal } = sampler.surfaceAtLatLon(latDeg, lonDeg);
    plots.push({
      id: `SP-${String(idx + 1).padStart(3, "0")}`,
      regionName: `Preview Region ${idx + 1}`,
      latDeg,
      lonDeg,
      surfacePosition: position,
      surfaceNormal: normal,
      status: statusCycle[idx % statusCycle.length],
      permitTier: tierCycle[idx % tierCycle.length],
      buildingId,
    });
  }

  if (plots.length < 12) {
    throw new Error(`Could only place ${plots.length} land plots (expected ≥ 12)`);
  }

  return plots;
}