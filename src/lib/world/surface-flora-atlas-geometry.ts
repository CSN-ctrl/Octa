import {
  BufferAttribute,
  BufferGeometry,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  FERN_ATLAS_UV,
  GRASS_ATLAS_UV,
} from "@/lib/world/sarakt-v3-atlas-regions";
import {
  FOLIAGE_CANOPY_V3C_CELL_UVS,
  foliageCanopyV3cCellUv,
} from "@/lib/world/sarakt-v3c-canopy-atlas";

export const FOLIAGE_CANOPY_CLUMP_UVS = FOLIAGE_CANOPY_V3C_CELL_UVS;
export const FOLIAGE_CANOPY_ATLAS_UV = FOLIAGE_CANOPY_V3C_CELL_UVS[0];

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

function bendAtlasBlade(
  geo: PlaneGeometry,
  bladeH: number,
  bendStrength = 0.12,
  droopAngleRad = 0.35,
): void {
  const pos = geo.attributes.position as BufferAttribute;
  for (let vi = 0; vi < pos.count; vi++) {
    const px = pos.getX(vi);
    const py = pos.getY(vi);
    const t = Math.max(0, (py + bladeH * 0.5) / bladeH);
    const widthTaper = 0.72 + (1.0 - t) * 0.55;
    pos.setX(vi, px * widthTaper);
    const droop = Math.sin(t * droopAngleRad) * bladeH * bendStrength;
    pos.setY(vi, py - droop * 0.28);
    pos.setZ(vi, pos.getZ(vi) + droop * 0.85);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

/** Short dense grass mound — blades fan 15–45° from a shared base (not vertical pickets). */
export function buildAtlasGrassTuftGeometry(blades = 17): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + ((i % 5) * 0.09 - 0.15);
    const fanDeg = 15 + (i % 9) * 3.5 + (i % 4) * 2;
    const fan = (Math.min(45, fanDeg) * Math.PI) / 180;
    const hScale = 0.42 + ((i * 13) % 11) * 0.08;
    const bladeH = 0.36 * hScale;
    const width = 0.09 + (i % 5) * 0.011;
    const geo = new PlaneGeometry(width, bladeH, 1, 6);
    applyAtlasRegion(geo, GRASS_ATLAS_UV);
    bendAtlasBlade(geo, bladeH, 0.2 + (i % 4) * 0.05, 0.42 + fan * 0.55);
    geo.rotateY(a);
    geo.rotateX(-fan * (0.75 + (i % 3) * 0.14));
    geo.rotateZ((i % 2 === 0 ? 1 : -1) * fan * 0.28);
    const baseR = 0.02 + (i % 4) * 0.01;
    geo.translate(Math.cos(a) * baseR, bladeH * 0.14, Math.sin(a) * baseR);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}

/** Single canopy atlas clump card (two crossed planes). */
export function buildSingleCanopyAtlasCardGeometry(
  region: { u0: number; u1: number; v0: number; v1: number },
): BufferGeometry {
  const geo = new PlaneGeometry(1.05, 1.02, 2, 4);
  applyAtlasRegion(geo, region);
  geo.translate(0, 0.42, 0);
  return geo;
}

/** Soft fern mound — crossed painted clumps (fern atlas + clump shapes). */
export function buildAtlasFernRosetteGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 0.66 + 0.25;
    const region = i === 0 ? FERN_ATLAS_UV : foliageCanopyV3cCellUv((i + 2) % 8);
    const geo = buildCanopyClumpCrossGeometry(region);
    geo.scale(0.26, 0.22, 0.26);
    geo.rotateX(-0.28);
    geo.rotateY(a);
    geo.translate(Math.cos(a) * 0.035, 0.11, Math.sin(a) * 0.035);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}

/** Three crossed painted cards — softer volumetric silhouette (v3b atlas). */
export function buildCanopyClumpCrossGeometry(
  region: { u0: number; u1: number; v0: number; v1: number },
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 1.12;
  const h = 1.06;
  for (let i = 0; i < 3; i++) {
    const rotY = (i / 3) * Math.PI;
    const geo = new PlaneGeometry(w, h, 3, 5);
    applyAtlasRegion(geo, region);
    const pos = geo.attributes.position as BufferAttribute;
    for (let vi = 0; vi < pos.count; vi++) {
      const py = pos.getY(vi);
      const t = (py + h * 0.5) / h;
      const bulge = 1.0 + Math.sin(t * Math.PI) * 0.12;
      pos.setX(vi, pos.getX(vi) * bulge);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.translate(0, h * 0.42, 0);
    geo.rotateY(rotY);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}