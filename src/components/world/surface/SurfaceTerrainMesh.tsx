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

function terrainVertexColor(x: number, z: number, night: number): Color {
  const soilDay = new Color("#171120");
  const soilNight = new Color("#21172c");
  const vein = new Color("#7f47e1");
  const crimsonBounce = new Color("#3a1528");
  const soil = soilDay.clone().lerp(soilNight, night * 0.65);
  const t = (Math.sin(x * 0.15) * Math.cos(z * 0.11) + 1) * 0.5;
  const c = soil.clone().lerp(vein, t * (0.28 - night * 0.12));
  if (night > 0.35) {
    c.lerp(crimsonBounce, night * 0.22 * t);
  }
  return c;
}

export function SurfaceTerrainMesh({ cyclePhase }: SurfaceTerrainMeshProps) {
  const night = nightBlend(cyclePhase);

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
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = surfaceTerrainHeight(x, z);
      pos.setY(i, y);
      const c = terrainVertexColor(x, z, night);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [night]);

  const emissive = useMemo(
    () => new Color("#1a1028").lerp(new Color("#4a1830"), night * 0.35),
    [night],
  );

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        roughness={0.94}
        metalness={0.06}
        emissive={emissive}
        emissiveIntensity={night * 0.08}
      />
    </mesh>
  );
}

export function sampleSurfaceYAt(x: number, z: number): number {
  return surfaceTerrainHeight(x, z);
}

export { surfaceTerrainNormal };