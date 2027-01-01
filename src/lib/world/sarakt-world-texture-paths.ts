/** Static URLs — only fetched when Sarakt surface mounts (no imports of three). */
export const SARAKT_WORLD_TEXTURE_BASE = "/textures/sarakt-world";

export const SARAKT_WORLD_TEXTURE_FILES = {
  soilAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/soil-albedo.webp`,
  soilNormal: `${SARAKT_WORLD_TEXTURE_BASE}/soil-normal.webp`,
  soilRoughness: `${SARAKT_WORLD_TEXTURE_BASE}/soil-roughness.webp`,
  soilVeinsEmissive: `${SARAKT_WORLD_TEXTURE_BASE}/soil-veins-emissive.webp`,
  barkAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/bark-albedo.webp`,
  barkNormal: `${SARAKT_WORLD_TEXTURE_BASE}/bark-normal.webp`,
  barkRoughness: `${SARAKT_WORLD_TEXTURE_BASE}/bark-roughness.webp`,
  rockAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/rock-albedo.webp`,
  rockNormal: `${SARAKT_WORLD_TEXTURE_BASE}/rock-normal.webp`,
  rockRoughness: `${SARAKT_WORLD_TEXTURE_BASE}/rock-roughness.webp`,
  leafCanopyAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/leaf-canopy-atlas.webp`,
  leafCanopyNormal: `${SARAKT_WORLD_TEXTURE_BASE}/leaf-canopy-normal.webp`,
  fernGrassAlbedo: `${SARAKT_WORLD_TEXTURE_BASE}/fern-grass-atlas.webp`,
  fernGrassNormal: `${SARAKT_WORLD_TEXTURE_BASE}/fern-grass-normal.webp`,
} as const;

/** Atlas UV sub-regions (4px gutter at u = 0.5). */
export const FERN_ATLAS_UV = { u0: 0.07, u1: 0.496, v0: 0.045, v1: 0.858 } as const;
export const GRASS_ATLAS_UV = { u0: 0.504, u1: 0.968, v0: 0.035, v1: 0.44 } as const;