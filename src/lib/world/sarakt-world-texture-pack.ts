/**
 * Active Sarakt surface painted texture pack. v3c ships painted canopies only;
 * other maps fall back to v3b when missing from the active folder.
 */
export const SARAKT_WORLD_TEXTURE_PACK_ID = "sarakt-world-v3c" as const;

export const SARAKT_WORLD_TEXTURE_FALLBACK_PACK_ID = "sarakt-world-v3b" as const;

const ACTIVE_BASE = `/textures/${SARAKT_WORLD_TEXTURE_PACK_ID}` as const;
const FALLBACK_BASE = `/textures/${SARAKT_WORLD_TEXTURE_FALLBACK_PACK_ID}` as const;

/** Files that always load from the active pack (v3c). */
export const SARAKT_WORLD_TEXTURE_CANOPY_FILES = {
  foliageCanopyAtlas: `${ACTIVE_BASE}/foliage-canopy-atlas.webp`,
  foliageCanopyAtlasTint: `${ACTIVE_BASE}/foliage-canopy-atlas-tint.webp`,
} as const;

/** Terrain / sky maps — active pack first, loader falls back to v3b. */
export const SARAKT_WORLD_TEXTURE_SHARED_FILES = {
  soilAlbedo: "soil-albedo.webp",
  soilVeinsEmissive: "soil-veins-emissive.webp",
  mossAlbedo: "moss-albedo.webp",
  pathAlbedo: "path-albedo.webp",
  rockAlbedo: "rock-albedo.webp",
  barkAlbedo: "bark-albedo.webp",
  grassFernAtlas: "grass-fern-atlas.webp",
  skyDayStrip: "sky-day-strip.webp",
  skyNightStrip: "sky-night-strip.webp",
} as const;

export type SaraktSharedTextureKey = keyof typeof SARAKT_WORLD_TEXTURE_SHARED_FILES;

/** Shared terrain/sky maps live in v3b — v3c only ships canopy atlases (avoids 404 probes). */
export function saraktSharedTextureUrl(key: SaraktSharedTextureKey): string {
  return `${FALLBACK_BASE}/${SARAKT_WORLD_TEXTURE_SHARED_FILES[key]}`;
}

export function saraktSharedTextureFallbackUrl(key: SaraktSharedTextureKey): string {
  return `${FALLBACK_BASE}/${SARAKT_WORLD_TEXTURE_SHARED_FILES[key]}`;
}

/** @deprecated Use `saraktSharedTextureUrl` + canopy files — kept for legacy imports. */
export const SARAKT_WORLD_TEXTURE_BASE = ACTIVE_BASE;

/** @deprecated Transitional flat map — prefer explicit loaders. */
export const SARAKT_WORLD_TEXTURE_FILES = {
  soilAlbedo: saraktSharedTextureUrl("soilAlbedo"),
  soilVeinsEmissive: saraktSharedTextureUrl("soilVeinsEmissive"),
  mossAlbedo: saraktSharedTextureUrl("mossAlbedo"),
  pathAlbedo: saraktSharedTextureUrl("pathAlbedo"),
  rockAlbedo: saraktSharedTextureUrl("rockAlbedo"),
  barkAlbedo: saraktSharedTextureUrl("barkAlbedo"),
  foliageCanopyAtlas: SARAKT_WORLD_TEXTURE_CANOPY_FILES.foliageCanopyAtlas,
  foliageCanopyAtlasTint: SARAKT_WORLD_TEXTURE_CANOPY_FILES.foliageCanopyAtlasTint,
  grassFernAtlas: saraktSharedTextureUrl("grassFernAtlas"),
  skyDayStrip: saraktSharedTextureUrl("skyDayStrip"),
  skyNightStrip: saraktSharedTextureUrl("skyNightStrip"),
} as const;