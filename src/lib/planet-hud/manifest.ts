import type { PlanetHudManifest } from "@/lib/planet-hud/types";
import { PLANET_HUD_ASSET_BASE } from "@/lib/planet-hud/types";

export async function fetchPlanetHudManifest(): Promise<PlanetHudManifest> {
  const res = await fetch(`${PLANET_HUD_ASSET_BASE}/manifest.json`);
  if (!res.ok) {
    throw new Error(`Planet HUD manifest fetch failed: ${res.status}`);
  }
  const json = (await res.json()) as PlanetHudManifest;
  if (json.version !== "1.1.0") {
    console.warn(`Unexpected planet HUD manifest version: ${json.version}`);
  }
  return json;
}

export function manifestTextureUrl(manifest: PlanetHudManifest, key: "heightmap" | "albedo" | "nightlights") {
  return `${PLANET_HUD_ASSET_BASE}/${manifest.maps[key].file}`;
}

export function manifestModelUrl(manifest: PlanetHudManifest, modelFile: string) {
  return `${PLANET_HUD_ASSET_BASE}/${modelFile}`;
}