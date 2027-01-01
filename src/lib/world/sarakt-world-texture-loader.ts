import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipMapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";
import { SARAKT_WORLD_TEXTURE_FILES } from "@/lib/world/sarakt-world-texture-paths";

export type SaraktWorldTextureSet = {
  soil: {
    albedo: Texture;
    normal: Texture;
    roughness: Texture;
    emissive: Texture;
  };
  bark: { albedo: Texture; normal: Texture; roughness: Texture };
  rock: { albedo: Texture; normal: Texture; roughness: Texture };
  leaf: { albedo: Texture; normal: Texture };
  fernGrass: { albedo: Texture; normal: Texture };
};

const SOIL_TILE_REPEAT = 10;

function configureTexture(
  tex: Texture,
  {
    srgb,
    wrap,
    repeat,
    anisotropy,
    flipY,
  }: {
    srgb: boolean;
    wrap: typeof RepeatWrapping | typeof ClampToEdgeWrapping;
    repeat?: [number, number];
    anisotropy: number;
    flipY?: boolean;
  },
): Texture {
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = LinearMipMapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  if (flipY !== undefined) tex.flipY = flipY;
  tex.needsUpdate = true;
  return tex;
}

function loadOne(loader: TextureLoader, url: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

export async function loadSaraktWorldTextures(anisotropy: number): Promise<SaraktWorldTextureSet> {
  const loader = new TextureLoader();
  const f = SARAKT_WORLD_TEXTURE_FILES;
  const [
    soilAlbedo,
    soilNormal,
    soilRoughness,
    soilEmissive,
    barkAlbedo,
    barkNormal,
    barkRoughness,
    rockAlbedo,
    rockNormal,
    rockRoughness,
    leafAlbedo,
    leafNormal,
    fgAlbedo,
    fgNormal,
  ] = await Promise.all([
    loadOne(loader, f.soilAlbedo),
    loadOne(loader, f.soilNormal),
    loadOne(loader, f.soilRoughness),
    loadOne(loader, f.soilVeinsEmissive),
    loadOne(loader, f.barkAlbedo),
    loadOne(loader, f.barkNormal),
    loadOne(loader, f.barkRoughness),
    loadOne(loader, f.rockAlbedo),
    loadOne(loader, f.rockNormal),
    loadOne(loader, f.rockRoughness),
    loadOne(loader, f.leafCanopyAlbedo),
    loadOne(loader, f.leafCanopyNormal),
    loadOne(loader, f.fernGrassAlbedo),
    loadOne(loader, f.fernGrassNormal),
  ]);

  const tile = [SOIL_TILE_REPEAT, SOIL_TILE_REPEAT] as [number, number];
  const repeat = RepeatWrapping;
  const clamp = ClampToEdgeWrapping;

  configureTexture(soilAlbedo, { srgb: true, wrap: repeat, repeat: tile, anisotropy });
  configureTexture(soilNormal, { srgb: false, wrap: repeat, repeat: tile, anisotropy });
  configureTexture(soilRoughness, { srgb: false, wrap: repeat, repeat: tile, anisotropy });
  configureTexture(soilEmissive, { srgb: true, wrap: repeat, repeat: tile, anisotropy });

  configureTexture(barkAlbedo, { srgb: true, wrap: repeat, repeat: [1, 6], anisotropy });
  configureTexture(barkNormal, { srgb: false, wrap: repeat, repeat: [1, 6], anisotropy });
  configureTexture(barkRoughness, { srgb: false, wrap: repeat, repeat: [1, 6], anisotropy });

  configureTexture(rockAlbedo, { srgb: true, wrap: repeat, repeat: [2, 2], anisotropy });
  configureTexture(rockNormal, { srgb: false, wrap: repeat, repeat: [2, 2], anisotropy });
  configureTexture(rockRoughness, { srgb: false, wrap: repeat, repeat: [2, 2], anisotropy });

  configureTexture(leafAlbedo, { srgb: true, wrap: clamp, anisotropy, flipY: true });
  configureTexture(leafNormal, { srgb: false, wrap: clamp, anisotropy, flipY: true });
  configureTexture(fgAlbedo, { srgb: true, wrap: clamp, anisotropy, flipY: true });
  configureTexture(fgNormal, { srgb: false, wrap: clamp, anisotropy, flipY: true });

  return {
    soil: { albedo: soilAlbedo, normal: soilNormal, roughness: soilRoughness, emissive: soilEmissive },
    bark: { albedo: barkAlbedo, normal: barkNormal, roughness: barkRoughness },
    rock: { albedo: rockAlbedo, normal: rockNormal, roughness: rockRoughness },
    leaf: { albedo: leafAlbedo, normal: leafNormal },
    fernGrass: { albedo: fgAlbedo, normal: fgNormal },
  };
}

export function disposeSaraktWorldTextures(set: SaraktWorldTextureSet | null): void {
  if (!set) return;
  const all = [
    set.soil.albedo,
    set.soil.normal,
    set.soil.roughness,
    set.soil.emissive,
    set.bark.albedo,
    set.bark.normal,
    set.bark.roughness,
    set.rock.albedo,
    set.rock.normal,
    set.rock.roughness,
    set.leaf.albedo,
    set.leaf.normal,
    set.fernGrass.albedo,
    set.fernGrass.normal,
  ];
  for (const tex of all) tex.dispose();
}

export { SOIL_TILE_REPEAT };