import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
} from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import {
  branchDefinitionsForVariant,
  canopyClumpAnchorsForTree,
} from "@/lib/world/sarakt-tree-branches";
import { SURFACE_HALF_EXTENT } from "@/lib/world/surface-terrain";

const MASK_SIZE = 256;
/** Center albedo multiplier — lower = darker pools (1.0 = no shade). */
const MIN_ALBEDO_MUL = 0.16;

function canopyFootprintRadius(tree: TreePlacement): number {
  const variant = tree.sizeVariant ?? "forest";
  const scale = tree.scale ?? 1;
  if (variant === "framing") return 4.35 * scale;
  if (variant === "hero") return 3.75 * scale;
  return 2.85 * scale;
}

/** World XZ under crown mass (branch tips), not trunk origin. */
export function canopyShadeFootprintCenter(tree: TreePlacement): { x: number; z: number } {
  const variant = tree.sizeVariant ?? "forest";
  const yaw = tree.yaw ?? 0;
  const scale = tree.scale ?? 1;
  const seed = yaw + scale * 0.17;
  const branches = branchDefinitionsForVariant(variant);
  const anchors = canopyClumpAnchorsForTree(branches, variant, seed);
  if (anchors.length === 0) return { x: tree.x, z: tree.z };
  let lx = 0;
  let lz = 0;
  for (const a of anchors) {
    lx += a.position.x;
    lz += a.position.z;
  }
  lx = (lx / anchors.length) * scale;
  lz = (lz / anchors.length) * scale;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return {
    x: tree.x + lx * cos - lz * sin,
    z: tree.z + lx * sin + lz * cos,
  };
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
  shadeFallback.flipY = false;
  shadeFallback.needsUpdate = true;
  return shadeFallback;
}

function worldToMaskPx(wx: number, wz: number, extent: number): [number, number] {
  const u = (wx + extent) / (2 * extent);
  const v = (wz + extent) / (2 * extent);
  const px = Math.round(u * (MASK_SIZE - 1));
  const py = Math.round((1 - v) * (MASK_SIZE - 1));
  return [px, py];
}

/** 256² multiply mask — 1 = lit, darker under crown centers aligned to branch tips. */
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
    const center = canopyShadeFootprintCenter(tree);
    const r = canopyFootprintRadius(tree);
    const r2 = r * r;
    const [minPxX] = worldToMaskPx(center.x - r, center.z - r, extent);
    const [maxPxX] = worldToMaskPx(center.x + r, center.z + r, extent);
    const [, minPxZ] = worldToMaskPx(center.x - r, center.z - r, extent);
    const [, maxPxZ] = worldToMaskPx(center.x + r, center.z + r, extent);
    const px0 = Math.max(0, Math.min(minPxX, maxPxX));
    const px1 = Math.min(MASK_SIZE - 1, Math.max(minPxX, maxPxX));
    const pz0 = Math.max(0, Math.min(minPxZ, maxPxZ));
    const pz1 = Math.min(MASK_SIZE - 1, Math.max(minPxZ, maxPxZ));

    for (let py = pz0; py <= pz1; py++) {
      for (let px = px0; px <= px1; px++) {
        const u = px / (MASK_SIZE - 1);
        const v = 1 - py / (MASK_SIZE - 1);
        const wx = u * 2 * extent - extent;
        const wz = v * 2 * extent - extent;
        const dx = wx - center.x;
        const dz = wz - center.z;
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
  tex.flipY = false;
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const CANOPY_SHADE_TERRAIN_EXTENT = SURFACE_HALF_EXTENT;