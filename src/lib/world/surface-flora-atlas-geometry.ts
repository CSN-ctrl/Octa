import {
  BufferAttribute,
  BufferGeometry,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  FERN_ATLAS_UV,
  GRASS_ATLAS_UV,
  FOLIAGE_CANOPY_ATLAS_UV,
  FOLIAGE_CANOPY_CLUMP_UVS,
} from "@/lib/world/sarakt-v3-atlas-regions";

export { FOLIAGE_CANOPY_ATLAS_UV, FOLIAGE_CANOPY_CLUMP_UVS };

/** Map plane UV into an atlas sub-rectangle (texture uses `flipY: true`, matching leaf canopy cards). */
export function applyAtlasRegion(
  geo: PlaneGeometry,
  region: { u0: number; u1: number; v0: number; v1: number },
  opts?: { flipTextureY?: boolean },
): void {
  const flipY = opts?.flipTextureY !== false;
  const du = region.u1 - region.u0;
  const dv = region.v1 - region.v0;
  const uv = geo.attributes.uv as BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const vAtlas = flipY ? 1 - v : v;
    uv.setXY(i, region.u0 + u * du, region.v0 + vAtlas * dv);
  }
  uv.needsUpdate = true;
}

/** Crossed 3-card grass tuft — right atlas half, ~1.15 : 1 aspect */
export function buildAtlasGrassTuftGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 0.52;
  const h = 0.48;
  const angles = [0, Math.PI * 0.55, Math.PI * 1.08];
  for (const a of angles) {
    const geo = new PlaneGeometry(w, h, 1, 2);
    applyAtlasRegion(geo, GRASS_ATLAS_UV);
    geo.rotateX(-0.12);
    geo.rotateY(a);
    geo.translate(0, h * 0.42, 0);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}

/** 4-card tall fern rosette — left atlas half, ~1 : 1.85 aspect */
export function buildAtlasFernRosetteGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 0.48;
  const h = 0.82;
  const count = 4;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.35;
    const geo = new PlaneGeometry(w, h, 1, 3);
    applyAtlasRegion(geo, FERN_ATLAS_UV);
    geo.rotateX(-0.38);
    geo.rotateY(a);
    geo.translate(Math.cos(a) * 0.06, h * 0.38, Math.sin(a) * 0.06);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}

/** Two crossed painted cards for one canopy-atlas clump shape. */
export function buildCanopyClumpCrossGeometry(
  region: { u0: number; u1: number; v0: number; v1: number },
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 1.15;
  const h = 1.05;
  for (const rotY of [0, Math.PI * 0.5]) {
    const geo = new PlaneGeometry(w, h, 1, 2);
    applyAtlasRegion(geo, region);
    geo.translate(0, h * 0.38, 0);
    geo.rotateY(rotY);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}