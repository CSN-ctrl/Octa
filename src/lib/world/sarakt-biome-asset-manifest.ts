/**
 * Sarakt /world biome — Brand Design Studio Blender GLBs (~1k tris, 512 px maps).
 */
const BIOME_MODEL_BASE = "/models/biome";

export const SARAKT_BIOME_GLB_PATHS = {
  emberfruit: `${BIOME_MODEL_BASE}/emberfruit.glb`,
  silverStoneNode: `${BIOME_MODEL_BASE}/silver-stone-node.glb`,
  silverStonePile: `${BIOME_MODEL_BASE}/silver-stone-pile.glb`,
  thornbackV2: `${BIOME_MODEL_BASE}/thornback-v2.glb`,
  thornbackV2Lod1: `${BIOME_MODEL_BASE}/thornback-v2-lod1.glb`,
  packBeast: `${BIOME_MODEL_BASE}/pack-beast.glb`,
  packBeastLod1: `${BIOME_MODEL_BASE}/pack-beast-lod1.glb`,
  duskplum: `${BIOME_MODEL_BASE}/duskplum.glb`,
  whiteTrunkLog: `${BIOME_MODEL_BASE}/white-trunk-log.glb`,
  whiteTrunkLogPile: `${BIOME_MODEL_BASE}/white-trunk-log-pile.glb`,
  forbiddenTechniqueAltar: `${BIOME_MODEL_BASE}/forbidden-technique-altar.glb`,
  /** Registered for future hamlet expansion — not placed in batch 2 CEO plot. */
  houseStone: `${BIOME_MODEL_BASE}/house-stone.glb`,
  houseTrunk: `${BIOME_MODEL_BASE}/house-trunk.glb`,
  houseStoneTrunk: `${BIOME_MODEL_BASE}/house-stone-trunk.glb`,
  houseStoneLod1: `${BIOME_MODEL_BASE}/house-stone-lod1.glb`,
  houseTrunkLod1: `${BIOME_MODEL_BASE}/house-trunk-lod1.glb`,
  houseStoneTrunkLod1: `${BIOME_MODEL_BASE}/house-stone-trunk-lod1.glb`,
} satisfies Record<string, string>;

export const BIOME_LOD1_DISTANCE_M = 25;

export const THORNBACK_V2_WALK_SPEED_MPS = 0.424;
export const THORNBACK_V2_WALK_CLIP_SEC = 1.33;
export const THORNBACK_V2_WALK_CROSSFADE_SEC = 0.3;

export const PACK_BEAST_WALK_SPEED_MPS = 0.478;
export const PACK_BEAST_PATH_ALONG_MIN = 10;
export const PACK_BEAST_PATH_ALONG_MAX = 38;
export const PACK_BEAST_PATH_END_IDLE_SEC = 1.25;

/** Authored bounds (m) for instance scaling — measured from GLB roots. */
export const EMBERFRUIT_GLB_MAX_RADIUS = 0.12;
export const SILVER_STONE_NODE_GLB_HEIGHT = 1.0475835800170898;
export const SILVER_STONE_PILE_GLB_HEIGHT = 0.37800270318984985;
export const DUSKPLUM_GLB_HEIGHT = 0.4583;
export const DUSKPLUM_TARGET_HEIGHT = 0.46;
export const WHITE_TRUNK_LOG_GLB_LENGTH = 1.7018;
export const WHITE_TRUNK_LOG_PILE_GLB_HEIGHT = 0.8389;
export const FORBIDDEN_ALTAR_GLB_HEIGHT = 1.996;
export const FORBIDDEN_ALTAR_TARGET_HEIGHT = 2.9;
export const HOUSE_STONE_TRUNK_GLB_HEIGHT = 4.0899;
export const HOUSE_STONE_TRUNK_TARGET_HEIGHT = 5.0;
export const THORNBACK_V2_GLB_BODY_LENGTH = 1.9339;

export const THORNBACK_TARGET_BODY_LENGTH = 1.2;
export const THORNBACK_V2_GLB_SCALE =
  THORNBACK_TARGET_BODY_LENGTH / THORNBACK_V2_GLB_BODY_LENGTH;

export const FORBIDDEN_ALTAR_GLB_SCALE =
  FORBIDDEN_ALTAR_TARGET_HEIGHT / FORBIDDEN_ALTAR_GLB_HEIGHT;
export const HOUSE_STONE_TRUNK_GLB_SCALE =
  HOUSE_STONE_TRUNK_TARGET_HEIGHT / HOUSE_STONE_TRUNK_GLB_HEIGHT;

/** On by default; set `VITE_SARAKT_SURFACE_THORNBACK=false` to hide Thornback v2. */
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