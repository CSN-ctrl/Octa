import { useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  PlaneGeometry,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { surfaceTerrainSegmentsForTier } from "@/lib/world/surface-visual-quality";
import {
  SURFACE_HALF_EXTENT,
  SURFACE_TILE_SIZE,
  surfaceTerrainHeight,
} from "@/lib/world/surface-terrain";

type SurfaceTerrainMeshProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

function terrainVertexColor(x: number, z: number, night: number): Color {
  const soilDay = new Color("#140d1e");
  const soilNight = new Color("#211432");
  const vein = new Color("#7f47e1");
  const veinBright = new Color("#a86bf0");
  const crimsonBounce = new Color("#3a1528");
  const soil = soilDay.clone().lerp(soilNight, night * 0.68);
  const veinNoise = (Math.sin(x * 0.21 + z * 0.17) * Math.cos(x * 0.09 - z * 0.13) + 1) * 0.5;
  const path = Math.exp(-((x * 0.04) ** 2 + (z + 2) ** 2 * 0.02) * 0.35);
  const c = soil.clone().lerp(vein, veinNoise * (0.32 - night * 0.1));
  c.lerp(veinBright, path * 0.22);
  if (night > 0.35) {
    c.lerp(crimsonBounce, night * 0.26 * veinNoise);
  }
  return c;
}

export function SurfaceTerrainMesh({ cyclePhase, graphicsTierId }: SurfaceTerrainMeshProps) {
  const night = nightBlend(cyclePhase);
  const segments = surfaceTerrainSegmentsForTier(graphicsTierId);

  const geometry = useMemo(() => {
    const gridSegments = Math.max(segments, Math.floor((SURFACE_HALF_EXTENT * 2) / SURFACE_TILE_SIZE));
    const geo = new PlaneGeometry(
      SURFACE_HALF_EXTENT * 2,
      SURFACE_HALF_EXTENT * 2,
      gridSegments,
      gridSegments,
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
  }, [night, segments]);

  const emissive = useMemo(
    () => new Color("#1a1028").lerp(new Color("#4a1830"), night * 0.38),
    [night],
  );

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        roughness={0.9}
        metalness={0.08}
        emissive={emissive}
        emissiveIntensity={night * 0.1}
      />
    </mesh>
  );
}

export { surfaceTerrainHeight as sampleSurfaceYAt } from "@/lib/world/surface-terrain";
export { surfaceTerrainNormal } from "@/lib/world/surface-terrain";