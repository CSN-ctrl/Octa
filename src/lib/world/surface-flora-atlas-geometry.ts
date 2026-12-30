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

/** Soft rounded grass clump — 4 crossed pairs, drooping atlas cards. */
export function buildAtlasGrassTuftGeometry(_cardCount = 6): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const h = 0.52;
  const w = 0.88;
  const pairs = 4;
  for (let i = 0; i < pairs; i++) {
    const a = (i / pairs) * Math.PI * 2 + 0.18;
    const clusterY = 0.12 + (i % 2) * 0.04;
    for (const rotY of [a, a + Math.PI * 0.5]) {
      const geo = new PlaneGeometry(w, h, 4, 7);
      applyAtlasRegion(geo, GRASS_ATLAS_UV);
      bendAtlasBlade(geo, h, 0.26, 0.68);
      geo.rotateX(-0.28);
      geo.rotateY(rotY);
      geo.rotateZ((i % 2 === 0 ? 1 : -1) * 0.04);
      geo.translate(Math.cos(a) * 0.06, h * 0.28 + clusterY, Math.sin(a) * 0.06);
      parts.push(geo);
    }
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
  const w = 0.95;
  const h = 0.88;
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