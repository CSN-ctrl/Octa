/**
 * Local grounded-surface height field (clean-room procedural, landing clearing).
 */

export const SURFACE_TILE_SIZE = 4;
export const SURFACE_HALF_EXTENT = 96;
export const SURFACE_EYE_HEIGHT = 1.65;
export const LANDING_CLEARING_RADIUS = 14;

function pathWanderX(along: number): number {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

/** Flatten height along the spawn trail so the walk remains gentle. */
function pathFlattenFactor(x: number, z: number): number {
  const along = -(z - TERRAIN_SPAWN_Z);
  if (along < -3 || along > 48) return 0;
  const wander = pathWanderX(along);
  const across = Math.abs(x - TERRAIN_SPAWN_X - wander);
  const core = Math.max(0, 1 - across / 2.1);
  const alongFade = Math.min(1, Math.max(0, (along + 2) / 6)) * (1 - Math.max(0, (along - 38) / 10));
  return core * core * alongFade * 0.72;
}

/** Matches DEFAULT_GROUNDED_POSE (avoid import cycle with spawn-anchor). */
const TERRAIN_SPAWN_X = 0.35;
const TERRAIN_SPAWN_Z = 5.5;

function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  return a * (1 - ux) * (1 - uz) + b * ux * (1 - uz) + c * (1 - ux) * uz + d * ux * uz;
}

function fbm(x: number, z: number): number {
  let amp = 0.55;
  let freq = 0.035;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < 4; i++) {
    sum += smoothNoise(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

/** World-space terrain height (y up). */
export function surfaceTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const clearing = Math.min(1, dist / LANDING_CLEARING_RADIUS);
  const bowl = (1 - clearing) * -0.35;
  const hills = (fbm(x, z) - 0.45) * 3.85;
  const ridge = Math.sin(x * 0.08) * Math.cos(z * 0.06) * 0.52;
  const raw = bowl + hills * clearing + ridge * clearing;
  const flat = pathFlattenFactor(x, z);
  const spawnFlat = Math.max(0, 1 - Math.hypot(x - TERRAIN_SPAWN_X, z - TERRAIN_SPAWN_Z) / 11);
  const blend = Math.min(1, flat + spawnFlat * 0.35);
  return raw * (1 - blend) + raw * 0.28 * blend;
}

export function surfaceTerrainNormal(x: number, z: number, epsilon = 0.35): [number, number, number] {
  const h = surfaceTerrainHeight(x, z);
  const hx = surfaceTerrainHeight(x + epsilon, z) - h;
  const hz = surfaceTerrainHeight(x, z + epsilon) - h;
  const nx = -hx / epsilon;
  const nz = -hz / epsilon;
  const ny = 1;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

export function clampToSurfaceBounds(x: number, z: number): [number, number] {
  const max = SURFACE_HALF_EXTENT - 2;
  return [Math.max(-max, Math.min(max, x)), Math.max(-max, Math.min(max, z))];
}

export function groundedCameraY(x: number, z: number, eyeHeight = SURFACE_EYE_HEIGHT): number {
  return surfaceTerrainHeight(x, z) + eyeHeight;
}