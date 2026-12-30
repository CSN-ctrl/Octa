import {
  LinearFilter,
  LinearMipMapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";
import { SARAKT_WORLD_V3_FILES } from "@/lib/world/sarakt-world-v3-texture-paths";

export type SaraktWorldV3TextureSet = {
  soil: Texture;
  moss: Texture;
  path: Texture;
  rock: Texture;
  bark: Texture;
  foliageAtlas: Texture;
};

const TILE = 8;

function loadOne(loader: TextureLoader, url: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = RepeatWrapping;
        tex.wrapT = RepeatWrapping;
        tex.repeat.set(TILE, TILE);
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

/** Legacy-compatible view for components still expecting bark / fernGrass / leaf slots. */
export type SaraktWorldTextureSetCompat = {
  soil: { albedo: Texture; normal: null; roughness: null; emissive: null };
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
  const f = SARAKT_WORLD_V3_FILES;
  const [soil, moss, path, rock, bark, foliageAtlas] = await Promise.all([
    loadOne(loader, f.soil),
    loadOne(loader, f.moss),
    loadOne(loader, f.path),
    loadOne(loader, f.rock),
    loadOne(loader, f.bark),
    loadOne(loader, f.foliageAtlas),
  ]);
  for (const tex of [soil, moss, path, rock, bark, foliageAtlas]) {
    tex.anisotropy = Math.min(anisotropy, 8);
  }
  foliageAtlas.wrapS = foliageAtlas.wrapT = RepeatWrapping;
  foliageAtlas.repeat.set(1, 1);

  const v3 = { soil, moss, path, rock, bark, foliageAtlas };

  return {
    soil: { albedo: soil, normal: null, roughness: null, emissive: null },
    bark: { albedo: bark, normal: null, roughness: null },
    rock: { albedo: rock, normal: null, roughness: null },
    leaf: { albedo: foliageAtlas, normal: null },
    fernGrass: { albedo: foliageAtlas, normal: null },
    moss,
    path,
    v3,
  };
}

export function disposeSaraktWorldV3Textures(set: SaraktWorldTextureSetCompat | null): void {
  if (!set) return;
  const unique = new Set<Texture>([
    set.v3.soil,
    set.v3.moss,
    set.v3.path,
    set.v3.rock,
    set.v3.bark,
    set.v3.foliageAtlas,
  ]);
  for (const tex of unique) tex.dispose();
}

export { TILE as V3_TERRAIN_TILE_REPEAT };