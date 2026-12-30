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
  bendStrength = 0.18,
  droopAngleRad = 0.55,
): void {
  const pos = geo.attributes.position as BufferAttribute;
  for (let vi = 0; vi < pos.count; vi++) {
    const px = pos.getX(vi);
    const py = pos.getY(vi);
    const t = Math.max(0, (py + bladeH * 0.5) / bladeH);
    const widthTaper = 0.55 + (1.0 - t) * 0.72;
    pos.setX(vi, px * widthTaper);
    const droop = Math.sin(t * droopAngleRad) * bladeH * bendStrength;
    pos.setY(vi, py - droop * 0.35);
    pos.setZ(vi, pos.getZ(vi) + droop);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

/** Single wide grass atlas card (soft alpha fringe from texture). */
export function buildCanopyStyleGrassCardGeometry(): BufferGeometry {
  const geo = new PlaneGeometry(0.78, 0.82, 3, 6);
  applyAtlasRegion(geo, GRASS_ATLAS_UV);
  bendAtlasBlade(geo, 0.82, 0.22, 0.62);
  geo.translate(0, 0.38, 0);
  return geo;
}

/** 5–7 crossed grass cards + optional fern accent — rounded, drooping silhouettes. */
export function buildAtlasGrassTuftGeometry(cardCount = 6): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const h = 0.68;
  const w = 0.72;
  const count = Math.max(5, Math.min(7, cardCount));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.31 + (i % 2) * 0.12;
    const geo = new PlaneGeometry(w, h, 3, 6);
    applyAtlasRegion(geo, GRASS_ATLAS_UV);
    bendAtlasBlade(geo, h, 0.2, 0.55 + (i % 3) * 0.08);
    geo.rotateX(-0.08);
    geo.rotateY(a);
    geo.rotateZ((i % 2 === 0 ? 1 : -1) * 0.06);
    geo.translate(0, h * 0.32, 0);
    parts.push(geo);
  }
  if (count >= 6) {
    const fernA = 0.85 + (count % 3) * 0.4;
    const fernGeo = new PlaneGeometry(w * 0.82, h * 0.92, 2, 5);
    applyAtlasRegion(fernGeo, FERN_ATLAS_UV);
    bendAtlasBlade(fernGeo, h * 0.92, 0.16, 0.48);
    fernGeo.rotateX(-0.22);
    fernGeo.rotateY(fernA);
    fernGeo.translate(Math.cos(fernA) * 0.05, h * 0.34, Math.sin(fernA) * 0.05);
    parts.push(fernGeo);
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

/** 3 crossed fern cards — left atlas half, no radial fan. */
export function buildAtlasFernRosetteGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 0.46;
  const h = 0.78;
  const fernCards = 3;
  for (let i = 0; i < fernCards; i++) {
    const a = (i / fernCards) * Math.PI * 2 + 0.22;
    const geo = new PlaneGeometry(w, h, 2, 4);
    applyAtlasRegion(geo, FERN_ATLAS_UV);
    bendAtlasBlade(geo, h, 0.1);
    geo.rotateX(-0.24);
    geo.rotateY(a);
    geo.translate(0, h * 0.34, 0);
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