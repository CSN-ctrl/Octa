/**
 * Free 360° orbit constraints for Sarakt Prime overview and plot-focus modes.
 */

export const ORBIT_AZIMUTH_MIN = -Infinity;
export const ORBIT_AZIMUTH_MAX = Infinity;
export const ORBIT_POLAR_MIN = 0.04;
export const ORBIT_POLAR_MAX = Math.PI - 0.04;

export const OVERVIEW_MIN_DISTANCE = 1.45;
export const OVERVIEW_MAX_DISTANCE = 6;

/** Minimum offset from plot surface anchor along the view (OrbitControls target = plot surface). */
export const PLOT_ORBIT_MIN_DISTANCE = 0.11;

/** Extra radial clearance above local sampled surface radius (planet center). */
export const PLOT_TERRAIN_SURFACE_CLEARANCE = 0.09;

const OVERVIEW_TARGET_Y = 0.1;

/**
 * OrbitControls `minDistance` while focused on a plot (camera target = surface point).
 * Clamps so the camera cannot move through the displaced terrain shell.
 */
export function plotOrbitMinDistance(surfaceRadiusFromCenter: number, planetOceanRadius = 1): number {
  const shellLift = Math.max(0, surfaceRadiusFromCenter - planetOceanRadius);
  const terrainAware = PLOT_ORBIT_MIN_DISTANCE + shellLift * 0.35;
  return Math.max(PLOT_ORBIT_MIN_DISTANCE, terrainAware);
}

/**
 * While in overview, keep camera outside the atmosphere shell with a small margin.
 */
export function overviewOrbitMinDistance(planetShellRadius = 1.04): number {
  return Math.max(OVERVIEW_MIN_DISTANCE, planetShellRadius + 0.38);
}

/** Whether azimuth limits allow a full 360° yaw orbit. */
export function allowsFullAzimuthOrbit(
  minAzimuth: number = ORBIT_AZIMUTH_MIN,
  maxAzimuth: number = ORBIT_AZIMUTH_MAX,
): boolean {
  return !Number.isFinite(minAzimuth) && !Number.isFinite(maxAzimuth);
}

/** Polar arc spans nearly full sphere (excluding singularities at poles). */
export function polarOrbitSpanRadians(
  minPolar: number = ORBIT_POLAR_MIN,
  maxPolar: number = ORBIT_POLAR_MAX,
): number {
  return maxPolar - minPolar;
}

export function isTerrainClearanceSafe(
  cameraDistanceFromPlot: number,
  surfaceRadiusFromCenter: number,
  planetOceanRadius = 1,
): boolean {
  const minDist = plotOrbitMinDistance(surfaceRadiusFromCenter, planetOceanRadius);
  return cameraDistanceFromPlot >= minDist - 1e-4;
}

export function overviewHeroTargetY(): number {
  return OVERVIEW_TARGET_Y;
}