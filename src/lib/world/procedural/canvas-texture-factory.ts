import {
  CanvasTexture,
  LinearFilter,
  LinearMipMapLinearFilter,
  SRGBColorSpace,
  type Texture,
} from "three";

export type CanvasSize = 256 | 512 | 1024;

export function createCanvas(size: CanvasSize): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

export function canvasToTexture(
  canvas: HTMLCanvasElement,
  { srgb = true, mipmaps = true }: { srgb?: boolean; mipmaps?: boolean } = {},
): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.minFilter = mipmaps ? LinearMipMapLinearFilter : LinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = mipmaps;
  if (srgb) tex.colorSpace = SRGBColorSpace;
  return tex;
}

const textureCache = new Map<string, Texture>();

export function getOrCreateProceduralTexture(
  key: string,
  factory: () => Texture,
): Texture {
  let tex = textureCache.get(key);
  if (!tex) {
    tex = factory();
    textureCache.set(key, tex);
  }
  return tex;
}

export function disposeProceduralTextureCache(): void {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
}