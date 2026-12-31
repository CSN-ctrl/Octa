import { useMemo } from "react";
import {
  AdditiveBlending,
  DoubleSide,
  Color,
  MeshBasicMaterial,
  type Texture,
} from "three";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const CRIMSON = new Color("#f02a18");

/** Additive back-face shell — thin crimson crown outline against the night sky. */
export function useCrownCrimsonRimShellMaterial(map: Texture | null | undefined): MeshBasicMaterial {
  return useMemo(() => {
    const alpha = map ?? saraktShaderFallbackTexture();
    return new MeshBasicMaterial({
      color: CRIMSON,
      alphaMap: alpha,
      transparent: true,
      opacity: 0.52,
      blending: AdditiveBlending,
      side: DoubleSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }, [map]);
}