import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipMapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";
import {
  SARAKT_WORLD_TEXTURE_CANOPY_FILES,
  type SaraktSharedTextureKey,
  saraktSharedTextureFallbackUrl,
  saraktSharedTextureUrl,
} from "@/lib/world/sarakt-world-texture-pack";

export type SaraktWorldV3TextureSet = {
  soilAlbedo: Texture;
  soilVeinsEmissive: Texture;
  moss: Texture;
  path: Texture;
  rock: Texture;
  bark: Texture;
  foliageCanopyAtlas: Texture;
  foliageCanopyAtlasTint: Texture;
  grassFernAtlas: Texture;
  skyDayStrip: Texture;
  skyNightStrip: Texture;
};

/** World-space repeats; macro shader breaks up tiling. */
const TILE = 2.2;

function loadSkyStrip(loader: TextureLoader, url: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = RepeatWrapping;
        tex.wrapT = ClampToEdgeWrapping;
        tex.colorSpace = SRGBColorSpace;
        tex.anisotropy = 4;
        tex.minFilter = LinearMipMapLinearFilter;
        tex.magFilter = LinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

function loadOne(
  loader: TextureLoader,
  url: string,
  { repeat = true }: { repeat?: boolean } = {},
): Promise<Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping;
        tex.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
        if (repeat) tex.repeat.set(TILE, TILE);
        tex.colorSpace = SRGBColorSpace;
        tex.anisotropy = 4;
        tex.minFilter = LinearMipMapLinearFilter;
        tex.magFilter = LinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

function loadShared(
  loader: TextureLoader,
  key: SaraktSharedTextureKey,
  opts?: { repeat?: boolean },
): Promise<Texture> {
  const primary = saraktSharedTextureUrl(key);
  const fallback = saraktSharedTextureFallbackUrl(key);
  return loadOne(loader, primary, opts).catch(() => loadOne(loader, fallback, opts));
}

export type SaraktWorldTextureSetCompat = {
  soil: { albedo: Texture; normal: null; roughness: null; emissive: Texture };
  bark: { albedo: Texture; normal: null; roughness: null };
  rock: { albedo: Texture; normal: null; roughness: null };
  leaf: { albedo: Texture; normal: null };
  fernGrass: { albedo: Texture; normal: null };
  moss: Texture;
  path: Texture;
  v3: SaraktWorldV3TextureSet;
};

export async function loadSaraktWorldV3Textures(anisotropy: number): Promise<SaraktWorldTextureSetCompat> {
  const loader = new TextureLoader();
  const [
    soilAlbedo,
    soilVeinsEmissive,
    moss,
    path,
    rock,
    bark,
    foliageCanopyAtlas,
    foliageCanopyAtlasTint,
    grassFernAtlas,
    skyDayStrip,
    skyNightStrip,
  ] = await Promise.all([
    loadShared(loader, "soilAlbedo"),
    loadShared(loader, "soilVeinsEmissive"),
    loadShared(loader, "mossAlbedo"),
    loadShared(loader, "pathAlbedo"),
    loadShared(loader, "rockAlbedo"),
    loadShared(loader, "barkAlbedo"),
    loadOne(loader, SARAKT_WORLD_TEXTURE_CANOPY_FILES.foliageCanopyAtlas, { repeat: false }),
    loadOne(loader, SARAKT_WORLD_TEXTURE_CANOPY_FILES.foliageCanopyAtlasTint, { repeat: false }),
    loadShared(loader, "grassFernAtlas", { repeat: false }),
    loadShared(loader, "skyDayStrip"),
    loadShared(loader, "skyNightStrip"),
  ]);
  for (const tex of [soilAlbedo, soilVeinsEmissive, moss, path, rock, bark]) {
    tex.anisotropy = Math.min(anisotropy, 8);
  }
  soilVeinsEmissive.colorSpace = SRGBColorSpace;

  const v3 = {
    soilAlbedo,
    soilVeinsEmissive,
    moss,
    path,
    rock,
    bark,
    foliageCanopyAtlas,
    foliageCanopyAtlasTint,
    grassFernAtlas,
    skyDayStrip,
    skyNightStrip,
  };

  return {
    soil: { albedo: soilAlbedo, normal: null, roughness: null, emissive: soilVeinsEmissive },
    bark: { albedo: bark, normal: null, roughness: null },
    rock: { albedo: rock, normal: null, roughness: null },
    leaf: { albedo: foliageCanopyAtlas, normal: null },
    fernGrass: { albedo: grassFernAtlas, normal: null },
    moss,
    path,
    v3,
  };
}

export function disposeSaraktWorldV3Textures(set: SaraktWorldTextureSetCompat | null): void {
  if (!set) return;
  const unique = new Set<Texture>(Object.values(set.v3));
  for (const tex of unique) tex.dispose();
}

export { TILE as V3_TERRAIN_TILE_REPEAT };