import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
} from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { SURFACE_HALF_EXTENT } from "@/lib/world/surface-terrain";

const MASK_SIZE = 256;
const MIN_ALBEDO_MUL = 0.26;

function canopyFootprintRadius(tree: TreePlacement): number {
  const variant = tree.sizeVariant ?? "forest";
  const scale = tree.scale ?? 1;
  if (variant === "framing") return 4.25 * scale;
  if (variant === "hero") return 3.65 * scale;
  return 2.75 * scale;
}

function smoothFalloff(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

let shadeFallback: DataTexture | null = null;

export function canopyShadeFallbackTexture(): DataTexture {
  if (shadeFallback) return shadeFallback;
  const data = new Uint8Array([255, 255, 255, 255]);
  shadeFallback = new DataTexture(data, 1, 1, RGBAFormat, UnsignedByteType);
  shadeFallback.needsUpdate = true;
  return shadeFallback;
}

/** 256² multiply mask (RGBA, .r channel) — 1 = lit, ~0.48 under crowns. */
export function buildCanopyShadeMaskTexture(trees: TreePlacement[]): DataTexture {
  const data = new Uint8Array(MASK_SIZE * MASK_SIZE * 4);
  for (let i = 0; i < MASK_SIZE * MASK_SIZE; i++) {
    const o = i * 4;
    data[o] = 255;
    data[o + 1] = 255;
    data[o + 2] = 255;
    data[o + 3] = 255;
  }
  const extent = SURFACE_HALF_EXTENT;

  for (const tree of trees) {
    const r = canopyFootprintRadius(tree);
    const r2 = r * r;
    const minPxX = Math.floor(((tree.x - r + extent) / (2 * extent)) * MASK_SIZE);
    const maxPxX = Math.ceil(((tree.x + r + extent) / (2 * extent)) * MASK_SIZE);
    const minPxZ = Math.floor(((tree.z - r + extent) / (2 * extent)) * MASK_SIZE);
    const maxPxZ = Math.ceil(((tree.z + r + extent) / (2 * extent)) * MASK_SIZE);

    for (let py = Math.max(0, minPxZ); py < Math.min(MASK_SIZE, maxPxZ); py++) {
      for (let px = Math.max(0, minPxX); px < Math.min(MASK_SIZE, maxPxX); px++) {
        const wx = (px / (MASK_SIZE - 1)) * 2 * extent - extent;
        const wz = (py / (MASK_SIZE - 1)) * 2 * extent - extent;
        const dx = wx - tree.x;
        const dz = wz - tree.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        const t = Math.sqrt(d2) / r;
        const mul = MIN_ALBEDO_MUL + (1 - MIN_ALBEDO_MUL) * smoothFalloff(t);
        const byte = Math.round(mul * 255);
        const idx = (py * MASK_SIZE + px) * 4;
        if (byte < data[idx]!) {
          data[idx] = byte;
          data[idx + 1] = byte;
          data[idx + 2] = byte;
        }
      }
    }
  }

  const tex = new DataTexture(data, MASK_SIZE, MASK_SIZE, RGBAFormat, UnsignedByteType);
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const CANOPY_SHADE_TERRAIN_EXTENT = SURFACE_HALF_EXTENT;