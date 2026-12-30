/**
 * Single switch for the active Sarakt surface painted texture pack folder under `public/textures/`.
 * v3c delivery (foliage-canopy-atlas.webp): copy into `public/textures/sarakt-world-v3c/` then set id below.
 */
export const SARAKT_WORLD_TEXTURE_PACK_ID = "sarakt-world-v3b" as const;

export const SARAKT_WORLD_TEXTURE_BASE = `/textures/${SARAKT_WORLD_TEXTURE_PACK_ID}` as const;

export const SARAKT_WORLD_TEXTURE_FILES = {
  soilAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/soil-albedo.webp`,
  soilVeinsEmissive: `${SARAKT_WORLD_TEXTURE_BASE}/soil-veins-emissive.webp`,
  mossAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/moss-albedo.webp`,
  pathAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/path-albedo.webp`,
  rockAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/rock-albedo.webp`,
  barkAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/bark-albedo.webp`,
  foliageCanopyAtlas: `${SARAKT_WORLD_TEXTURE_BASE}/foliage-canopy-atlas.webp`,
  grassFernAtlas: `${SARAKT_WORLD_TEXTURE_BASE}/grass-fern-atlas.webp`,
  skyDayStrip: `${SARAKT_WORLD_TEXTURE_BASE}/sky-day-strip.webp`,
  skyNightStrip: `${SARAKT_WORLD_TEXTURE_BASE}/sky-night-strip.webp`,
} as const;