/**
 * Sarakt /world biome — Brand Design Studio Blender GLBs (~1k tris, 512 px maps).
 * Drop replacement: set path; null falls back to legacy procedural placeholder.
 */
const BIOME_MODEL_BASE = "/models/biome";

export const SARAKT_BIOME_GLB_PATHS = {
  emberfruit: `${BIOME_MODEL_BASE}/emberfruit.glb`,
  silverStoneNode: `${BIOME_MODEL_BASE}/silver-stone-node.glb`,
  silverStonePile: `${BIOME_MODEL_BASE}/silver-stone-pile.glb`,
  thornback: `${BIOME_MODEL_BASE}/thornback.glb`,
} satisfies Record<string, string>;

/** Authored bounds (m) for instance scaling — see public/models/biome/*.glb. */
export const EMBERFRUIT_GLB_MAX_RADIUS = 0.12;
export const SILVER_STONE_NODE_GLB_HEIGHT = 1.0475835800170898;
export const SILVER_STONE_PILE_GLB_HEIGHT = 0.37800270318984985;
export const THORNBACK_GLB_BODY_LENGTH = 2.2056775093078613;

export const THORNBACK_TARGET_BODY_LENGTH = 1.2;
export const THORNBACK_GLB_SCALE = THORNBACK_TARGET_BODY_LENGTH / THORNBACK_GLB_BODY_LENGTH;

/** On by default; set `VITE_SARAKT_SURFACE_THORNBACK=false` to hide all tiers. */
export function isSaraktThornbackSurfaceEnabled(): boolean {
  return import.meta.env.VITE_SARAKT_SURFACE_THORNBACK !== "false";
}

export type SaraktBiomeGlbKey = keyof typeof SARAKT_BIOME_GLB_PATHS;

export function saraktBiomeGlbPath(key: SaraktBiomeGlbKey): string | null {
  const path = SARAKT_BIOME_GLB_PATHS[key];
  return path && path.length > 0 ? path : null;
}

/** Emissive map is baked at factor 1 in GLB — drive in shader at runtime. */
export function saraktBiomeEmissiveIntensity(nightMix: number): number {
  return 0.3 + nightMix * 1.45;
}