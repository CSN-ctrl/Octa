import { DataTexture, RGBAFormat, SRGBColorSpace, type Texture } from "three";

let whitePixel: DataTexture | null = null;

/** 1×1 white — keeps custom shaders valid before async textures load. */
export function saraktShaderFallbackTexture(): Texture {
  if (whitePixel) return whitePixel;
  const data = new Uint8Array([255, 255, 255, 255]);
  whitePixel = new DataTexture(data, 1, 1, RGBAFormat);
  whitePixel.colorSpace = SRGBColorSpace;
  whitePixel.needsUpdate = true;
  return whitePixel;
}