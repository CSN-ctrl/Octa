import type { Texture } from "three";

/** Assign `map` only when a texture exists — avoids Three.js `map` undefined warnings. */
export function applyAlbedoMap(
  material: { map: Texture | null; needsUpdate?: boolean },
  texture: Texture | null | undefined,
): void {
  if (!texture) return;
  if (material.map === texture) return;
  material.map = texture;
  material.needsUpdate = true;
}