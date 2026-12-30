import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
} from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { SURFACE_HALF_EXTENT } from "@/lib/world/surface-terrain";

const MASK_SIZE = 256;
const MIN_ALBEDO_MUL = 0.55;

function canopyFootprintRadius(tree: TreePlacement): number {
  const variant = tree.sizeVariant ?? "forest";
  const scale = tree.scale ?? 1;
  if (variant === "framing") return 3.65 * scale;
  if (variant === "hero") return 3.1 * scale;
  return 2.25 * scale;
}

function smoothFalloff(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** 256² multiply mask: 1 = lit ground, ~0.6 under crown centers. */
let shadeFallback: DataTexture | null = null;

export function canopyShadeFallbackTexture(): DataTexture {
  if (shadeFallback) return shadeFallback;
  const data = new Uint8Array([255]);
  shadeFallback = new DataTexture(data, 1, 1, RedFormat, UnsignedByteType);
  shadeFallback.needsUpdate = true;
  return shadeFallback;
}

export function buildCanopyShadeMaskTexture(trees: TreePlacement[]): DataTexture {
  const data = new Uint8Array(MASK_SIZE * MASK_SIZE);
  data.fill(255);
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
        const idx = py * MASK_SIZE + px;
        const byte = Math.round(mul * 255);
        if (byte < data[idx]!) data[idx] = byte;
      }
    }
  }

  const tex = new DataTexture(data, MASK_SIZE, MASK_SIZE, RedFormat, UnsignedByteType);
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const CANOPY_SHADE_TERRAIN_EXTENT = SURFACE_HALF_EXTENT;