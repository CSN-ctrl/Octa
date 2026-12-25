import {
  BufferAttribute,
  BufferGeometry,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  FERN_ATLAS_UV,
  GRASS_ATLAS_UV,
} from "@/lib/world/sarakt-world-texture-paths";

function applyAtlasRegion(
  geo: PlaneGeometry,
  region: { u0: number; u1: number; v0: number; v1: number },
): void {
  const uv = geo.attributes.uv as BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, region.u0 + u * (region.u1 - region.u0), region.v0 + v * (region.v1 - region.v0));
  }
  uv.needsUpdate = true;
}

/** Crossed 3-card grass tuft — right atlas half, ~1.15 : 1 aspect */
export function buildAtlasGrassTuftGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const w = 0.38;
  const h = 0.33;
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
  const w = 0.36;
  const h = 0.66;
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