import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, InstancedMesh, MeshStandardMaterial, Texture } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { applyGrassWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import {
  buildAtlasFernRosetteGeometry,
  buildAtlasGrassTuftGeometry,
} from "@/lib/world/surface-flora-atlas-geometry";
import {
  buildFernRosetteGeometry,
  buildGrassTuftGeometry,
} from "@/lib/world/procedural/surface-flora-geometry";
import { fernFrondTexture } from "@/lib/world/procedural/textures/surface-procedural-maps";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import { placeSurfaceFloraMatrices } from "@/lib/world/surface-flora-placement";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

type InstancedSurfaceFloraProps = {
  cyclePhase: number;
  grassCount: number;
  fernCount: number;
  graphicsTierId: GraphicsTierId;
};

function createAtlasFloraMaterial(
  color: string,
  albedo: Texture,
  normal: Texture,
): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ color, roughness: 0.72 });
  mat.map = albedo;
  mat.normalMap = normal;
  mat.transparent = true;
  mat.alphaTest = 0.18;
  mat.side = DoubleSide;
  mat.depthWrite = false;
  applyGrassWindShader(mat);
  return mat;
}

function createSolidGrassMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ color: "#6d2cdd", roughness: 0.74, side: DoubleSide });
  applyGrassWindShader(mat);
  return mat;
}

export function InstancedSurfaceFlora({
  cyclePhase,
  grassCount,
  fernCount,
  graphicsTierId,
}: InstancedSurfaceFloraProps) {
  const textures = useSaraktWorldTextures();
  const grassRef = useRef<InstancedMesh>(null);
  const fernRef = useRef<InstancedMesh>(null);

  const atlasReady = textures != null;

  const proceduralFernMap = useMemo(() => {
    if (typeof document === "undefined") return null;
    return fernFrondTexture();
  }, []);

  const grassMat = useMemo(() => {
    if (textures) {
      return createAtlasFloraMaterial("#5e2cb2", textures.fernGrass.albedo, textures.fernGrass.normal);
    }
    return createSolidGrassMaterial();
  }, [textures]);

  const fernMat = useMemo(() => {
    if (textures) {
      return createAtlasFloraMaterial("#7f47e1", textures.fernGrass.albedo, textures.fernGrass.normal);
    }
    if (!proceduralFernMap) return null;
    const mat = createSolidGrassMaterial();
    mat.color.set("#7f47e1");
    mat.map = proceduralFernMap;
    mat.transparent = true;
    mat.alphaTest = 0.18;
    mat.depthWrite = false;
    return mat;
  }, [textures, proceduralFernMap]);

  const grassGeo = useMemo(
    () => (atlasReady ? buildAtlasGrassTuftGeometry() : buildGrassTuftGeometry(6)),
    [atlasReady],
  );
  const fernGeo = useMemo(
    () => (atlasReady ? buildAtlasFernRosetteGeometry() : buildFernRosetteGeometry(5)),
    [atlasReady],
  );

  const grassMatrices = useMemo(
    () => placeSurfaceFloraMatrices(grassCount, { seed: 42, tier: graphicsTierId, nearSpawnFraction: 0.65 }),
    [grassCount, graphicsTierId],
  );
  const fernMatrices = useMemo(
    () => placeSurfaceFloraMatrices(fernCount, { seed: 81, tier: graphicsTierId, nearSpawnFraction: 0.55 }),
    [fernCount, graphicsTierId],
  );

  useEffect(() => {
    const mesh = grassRef.current;
    if (!mesh) return;
    grassMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = grassMatrices.length;
    mesh.computeBoundingSphere();
  }, [grassMatrices]);

  useEffect(() => {
    const mesh = fernRef.current;
    if (!mesh) return;
    fernMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = fernMatrices.length;
    mesh.computeBoundingSphere();
  }, [fernMatrices]);

  useFrame((state) => {
    const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);
    const n = nightBlend(cyclePhase);
    const em = Math.min(0.75, surfaceFloraEmissiveIntensity(cyclePhase) * (0.5 + n * 0.4));
    const t = state.clock.elapsedTime;
    for (const mat of [grassMat, fernMat].filter((m): m is MeshStandardMaterial => m != null)) {
      mat.emissive.set(emissiveHex);
      mat.emissiveIntensity = em;
      const shader = mat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
      if (shader?.uniforms?.uTime) {
        shader.uniforms.uTime.value = t;
      }
    }
  });

  return (
    <group>
      <instancedMesh
        ref={grassRef}
        args={[grassGeo, grassMat, grassCount]}
        frustumCulled={false}
      />
      {fernMat && fernGeo ? (
        <instancedMesh
          ref={fernRef}
          args={[fernGeo, fernMat, fernCount]}
          frustumCulled={false}
        />
      ) : null}
    </group>
  );
}