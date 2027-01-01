import type { GraphicsTierId } from "@/lib/planet-hud/types";

export type SaraktOnyroManifest = {
  version: number;
  heroes: {
    id: string;
    seed: number;
    lod: Partial<Record<GraphicsTierId, string>>;
    triangles: Partial<Record<GraphicsTierId, number>>;
  }[];
  groundCover: {
    species: string;
    lod: { low?: string; high?: string };
    triangles: { low?: number; high?: number };
  }[];
  accents: { id: string; url: string; triangles: number }[];
};

const MANIFEST_URL = "/models/sarakt-world/onyro/manifest.json";

let manifestPromise: Promise<SaraktOnyroManifest> | null = null;

export function loadSaraktOnyroManifest(): Promise<SaraktOnyroManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(MANIFEST_URL).then((r) => {
      if (!r.ok) throw new Error(`Onyro manifest ${r.status}`);
      return r.json() as Promise<SaraktOnyroManifest>;
    });
  }
  return manifestPromise;
}

export function heroGlbForTier(
  hero: SaraktOnyroManifest["heroes"][number],
  tier: GraphicsTierId,
): string | undefined {
  if (tier === "high") return hero.lod.high ?? hero.lod.medium ?? hero.lod.low;
  return hero.lod.low ?? hero.lod.medium ?? hero.lod.high;
}