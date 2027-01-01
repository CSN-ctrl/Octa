/**
 * Sarakt surface biome hand-authored asset drop-in (Blender GLB ~1k tris, 512 px).
 * Set each `glb` path when a model is ready; `null` keeps the current placeholder mesh.
 */
export const SARAKT_BIOME_GLB_PATHS = {
  emberfruit: null as string | null,
  silverStoneNode: null as string | null,
  thornback: null as string | null,
} satisfies Record<string, string | null>;

/** CEO: off until hand-modelled GLB ships; set `VITE_SARAKT_SURFACE_THORNBACK=true` to enable. */
export function isSaraktThornbackSurfaceEnabled(): boolean {
  return import.meta.env.VITE_SARAKT_SURFACE_THORNBACK === "true";
}

export type SaraktBiomeGlbKey = keyof typeof SARAKT_BIOME_GLB_PATHS;

export function saraktBiomeGlbPath(key: SaraktBiomeGlbKey): string | null {
  const path = SARAKT_BIOME_GLB_PATHS[key];
  return path && path.length > 0 ? path : null;
}