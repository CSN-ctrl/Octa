import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fernFrondTexture } from "@/lib/world/procedural/textures/surface-procedural-maps";

/** Curved blades fanned 15–45° from a shared base (fallback when atlas not ready). */
export function buildGrassTuftGeometry(blades = 12): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + (i % 3) * 0.12;
    const fanDeg = 18 + (i % 7) * 4;
    const fan = (Math.min(44, fanDeg) * Math.PI) / 180;
    const bladeH = 0.34 + (i % 5) * 0.04;
    const geo = new PlaneGeometry(0.065 + (i % 3) * 0.01, bladeH, 1, 5);
    const pos = geo.attributes.position as BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v);
      const taper = 1 - Math.max(0, y + bladeH * 0.5) / bladeH * 0.48;
      const x = pos.getX(v) * taper;
      const t = (y + bladeH * 0.5) / bladeH;
      const bend = t * t * bladeH * 0.14;
      pos.setX(v, x + bend * Math.sin(a) * 0.35);
      pos.setZ(v, bend * Math.cos(a) * 0.35 + t * bladeH * 0.08);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.rotateY(a);
    geo.rotateX(-fan * 0.85);
    const baseR = 0.03 + (i % 4) * 0.012;
    geo.translate(Math.cos(a) * baseR, bladeH * 0.12, Math.sin(a) * baseR);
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