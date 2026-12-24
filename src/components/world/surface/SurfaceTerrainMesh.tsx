import { useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  PlaneGeometry,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import {
  SURFACE_HALF_EXTENT,
  SURFACE_TILE_SIZE,
  surfaceTerrainHeight,
  surfaceTerrainNormal,
} from "@/lib/world/surface-terrain";

type SurfaceTerrainMeshProps = {
  cyclePhase: number;
};

export function SurfaceTerrainMesh({ cyclePhase }: SurfaceTerrainMeshProps) {
  const geometry = useMemo(() => {
    const segments = Math.floor((SURFACE_HALF_EXTENT * 2) / SURFACE_TILE_SIZE);
    const geo = new PlaneGeometry(
      SURFACE_HALF_EXTENT * 2,
      SURFACE_HALF_EXTENT * 2,
      segments,
      segments,
    );
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const soil = new Color("#1a1424");
    const vein = new Color("#7f47e1");
  for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = surfaceTerrainHeight(x, z);
      pos.setY(i, y);
      const t = (Math.sin(x * 0.15) * Math.cos(z * 0.11) + 1) * 0.5;
      const c = soil.clone().lerp(vein, t * 0.35);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const n = nightBlend(cyclePhase);
  const emissive = useMemo(() => new Color("#7f47e1").lerp(new Color("#d91b42"), n * 0.25), [n]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        roughness={0.92}
        metalness={0.08}
        emissive={emissive}
        emissiveIntensity={n * 0.12}
      />
    </mesh>
  );
}

export function sampleSurfaceYAt(x: number, z: number): number {
  return surfaceTerrainHeight(x, z);
}

export { surfaceTerrainNormal };