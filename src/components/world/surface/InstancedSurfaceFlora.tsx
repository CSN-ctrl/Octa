import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Texture,
  Vector3,
} from "three";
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
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type InstancedSurfaceFloraProps = {
  cyclePhase: number;
  grassCount: number;
  fernCount: number;
  graphicsTierId: GraphicsTierId;
};

function tierFloraScale(tier: GraphicsTierId): number {
  if (tier === "high") return 1.16;
  if (tier === "medium") return 1.09;
  return 1;
}

function placeMatrices(
  count: number,
  seed: number,
  minClearing: number,
  tier: GraphicsTierId,
): Matrix4[] {
  const rnd = seededRandom(seed);
  const scaleMul = tierFloraScale(tier);
  const matrices: Matrix4[] = [];
  const tmp = new Matrix4();
  const pos = new Vector3();
  const rot = new Euler();
  const quat = new Quaternion();
  const scale = new Vector3();
  let placed = 0;
  while (placed < count) {
    const edgeBias = rnd() < 0.55;
    let x: number;
    let z: number;
    if (edgeBias) {
      const ang = rnd() * Math.PI * 2;
      const r = 5.2 + rnd() * 11;
      x = Math.cos(ang) * r;
      z = Math.sin(ang) * r;
    } else {
      x = (rnd() * 2 - 1) * 74;
      z = (rnd() * 2 - 1) * 74;
    }
    if (Math.hypot(x, z) < minClearing) continue;
    const y = surfaceTerrainHeight(x, z);
    const s = (0.78 + rnd() * 0.52) * scaleMul;
    rot.set(0, rnd() * Math.PI * 2, 0);
    pos.set(x, y, z);
    quat.setFromEuler(rot);
    scale.set(s, (0.95 + rnd() * 0.32) * scaleMul, s);
    tmp.compose(pos, quat, scale);
    matrices.push(tmp.clone());
    placed += 1;
  }
  return matrices;
}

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
    () => placeMatrices(grassCount, 42, 5.5, graphicsTierId),
    [grassCount, graphicsTierId],
  );
  const fernMatrices = useMemo(
    () => placeMatrices(fernCount, 81, 7, graphicsTierId),
    [fernCount, graphicsTierId],
  );

  useEffect(() => {
    const mesh = grassRef.current;
    if (!mesh) return;
    grassMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = grassMatrices.length;
  }, [grassMatrices]);

  useEffect(() => {
    const mesh = fernRef.current;
    if (!mesh) return;
    fernMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = fernMatrices.length;
  }, [fernMatrices]);

  useFrame((state) => {
    const emissiveHex = floraCrimsonEmissiveHex(cyclePhase);
    const em = surfaceFloraEmissiveIntensity(cyclePhase);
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