import type { DisplacementParams, PlanetHudManifest } from "@/lib/planet-hud/types";
import { PLANET_HUD_ASSET_BASE } from "@/lib/planet-hud/types";

export async function fetchPlanetHudManifest(): Promise<PlanetHudManifest> {
  const res = await fetch(`${PLANET_HUD_ASSET_BASE}/manifest.json`);
  if (!res.ok) {
    throw new Error(`Planet HUD manifest fetch failed: ${res.status}`);
  }
  const json = (await res.json()) as PlanetHudManifest;
  if (json.version !== "1.6.0") {
    console.warn(`Unexpected planet HUD manifest version: ${json.version}`);
  }
  return json;
}

export function planetModelUrl(manifest: PlanetHudManifest) {
  return `${PLANET_HUD_ASSET_BASE}/${manifest.planetModel}`;
}

export function manifestModelUrl(_manifest: PlanetHudManifest, modelFile: string) {
  return `${PLANET_HUD_ASSET_BASE}/${modelFile}`;
}

export function vegetationModelUrl(manifest: PlanetHudManifest, id: "tree" | "grass") {
  const entry = manifest.vegetationModels.find((v) => v.id === id);
  if (!entry) throw new Error(`Vegetation model ${id} missing from manifest`);
  return manifestModelUrl(manifest, entry.file);
}

/** @deprecated v1.2 heightmap path — tests only */
export function displacementParamsFromManifest(manifest: PlanetHudManifest): DisplacementParams {
  const pbr = manifest.pbr;
  const hp = manifest.heightParams;
  if (!pbr || !hp) {
    return {
      seaLevel: 0.48,
      planetRadius: 1,
      displacementScale: 0.06,
      displacementBias: -0.03,
    };
  }
  return {
    seaLevel: hp.seaLevel,
    planetRadius: hp.planetRadius,
    displacementScale: pbr.displacementScale,
    displacementBias: pbr.displacementBias,
  };
}