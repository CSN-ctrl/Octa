import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fernFrondTexture } from "@/lib/world/procedural/textures/surface-procedural-maps";

/** 5–7 curved tapered blades fanned for one grass tuft */
export function buildGrassTuftGeometry(blades = 6): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    const geo = new PlaneGeometry(0.07, 0.42, 1, 4);
    const pos = geo.attributes.position as BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v);
      const taper = 1 - Math.max(0, y) * 0.55;
      const x = pos.getX(v) * taper;
      const bend = y * y * 0.12;
      pos.setX(v, x + bend * Math.sin(a));
      pos.setZ(v, bend * Math.cos(a));
    }
    geo.rotateY(a);
    geo.translate(0, 0.21, 0);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}

/** Five frond cards radiating — UVs map each plane to full fern texture */
export function buildFernRosetteGeometry(fronds = 5): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.2;
    const geo = new PlaneGeometry(0.62, 0.48);
    geo.rotateX(-0.45);
    geo.rotateY(a);
    geo.translate(Math.cos(a) * 0.08, 0.26, Math.sin(a) * 0.08);
    parts.push(geo);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? parts[0]!;
}

/** Warming cache for fern texture during module load in browser */
export function warmupFernTexture(): void {
  if (typeof document !== "undefined") {
    fernFrondTexture();
  }
}