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

/** Short dense grass mound — painted rounded clump cards (canopy atlas shapes). */
export function buildAtlasGrassTuftGeometry(_cardCount = 6): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const moundCount = 4;
  for (let i = 0; i < moundCount; i++) {
    const a = (i / moundCount) * Math.PI * 2 + 0.2;
    const region = FOLIAGE_CANOPY_CLUMP_UVS[i % FOLIAGE_CANOPY_CLUMP_UVS.length]!;
    const geo = buildCanopyClumpCrossGeometry(region);
    geo.scale(0.28, 0.24, 0.28);
    geo.rotateX(-0.22);
    geo.rotateY(a + (i % 2) * 0.28);
    geo.translate(Math.cos(a) * 0.04, 0.12, Math.sin(a) * 0.04);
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
  const uv = geo.attributes.uv as BufferAttribute;
  const local = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) {
    local[i * 2] = uv.getX(i);
    local[i * 2 + 1] = uv.getY(i);
  }
  geo.setAttribute("clumpLocalUv", new BufferAttribute(local, 2));
  applyAtlasRegion(geo, region);
  geo.translate(0, 0.42, 0);
  return geo;
}

/** Soft fern mound — crossed painted clumps (fern atlas + clump shapes). */
export function buildAtlasFernRosetteGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 0.66 + 0.25;
    const region = i === 0 ? FERN_ATLAS_UV : FOLIAGE_CANOPY_CLUMP_UVS[(i + 1) % 4]!;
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