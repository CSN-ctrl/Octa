import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipMapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";
import { SARAKT_WORLD_TEXTURE_FILES } from "@/lib/world/sarakt-world-texture-pack";

export type SaraktWorldV3TextureSet = {
  soilAlbedo: Texture;
  soilVeinsEmissive: Texture;
  moss: Texture;
  path: Texture;
  rock: Texture;
  bark: Texture;
  foliageCanopyAtlas: Texture;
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
  const f = SARAKT_WORLD_TEXTURE_FILES;
  const [
    soilAlbedo,
    soilVeinsEmissive,
    moss,
    path,
    rock,
    bark,
    foliageCanopyAtlas,
    grassFernAtlas,
    skyDayStrip,
    skyNightStrip,
  ] = await Promise.all([
    loadOne(loader, f.soilAlbedo),
    loadOne(loader, f.soilVeinsEmissive),
    loadOne(loader, f.mossAlbedo),
    loadOne(loader, f.pathAlbedo),
    loadOne(loader, f.rockAlbedo),
    loadOne(loader, f.barkAlbedo),
    loadOne(loader, f.foliageCanopyAtlas, { repeat: false }),
    loadOne(loader, f.grassFernAtlas, { repeat: false }),
    loadSkyStrip(loader, f.skyDayStrip),
    loadSkyStrip(loader, f.skyNightStrip),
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