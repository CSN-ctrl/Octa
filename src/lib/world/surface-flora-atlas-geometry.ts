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
): void {
  const pos = geo.attributes.position as BufferAttribute;
  for (let vi = 0; vi < pos.count; vi++) {
    const px = pos.getX(vi);
    const py = pos.getY(vi);
    const t = Math.max(0, (py + bladeH * 0.5) / bladeH);
    const widthTaper = 1.0 - t * 0.62;
    pos.setX(vi, px * widthTaper);
    const bend = t * t * bendStrength;
    pos.setZ(vi, pos.getZ(vi) + bend);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

/** 3 crossed grass cards + 1 fern accent — grass atlas half, soft bent silhouettes. */
export function buildAtlasGrassTuftGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 0.5;
  const h = 0.72;
  const grassCards = 3;
  for (let i = 0; i < grassCards; i++) {
    const a = (i / grassCards) * Math.PI * 2 + 0.15;
    const geo = new PlaneGeometry(w, h, 2, 5);
    applyAtlasRegion(geo, GRASS_ATLAS_UV);
    bendAtlasBlade(geo, h, 0.11);
    geo.rotateX(-0.03 - i * 0.015);
    geo.rotateY(a);
    geo.translate(0, h * 0.34, 0);
    parts.push(geo);
  }
  const fernA = 1.05;
  const fernGeo = new PlaneGeometry(w * 0.88, h * 1.05, 2, 4);
  applyAtlasRegion(fernGeo, FERN_ATLAS_UV);
  bendAtlasBlade(fernGeo, h * 1.05, 0.09);
  fernGeo.rotateX(-0.18);
  fernGeo.rotateY(fernA);
  fernGeo.translate(Math.cos(fernA) * 0.04, h * 0.36, Math.sin(fernA) * 0.04);
  parts.push(fernGeo);

  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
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