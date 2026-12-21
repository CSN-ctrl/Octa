import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from "three";
import { vegetationModelUrl } from "@/lib/planet-hud/manifest";
import { scatterVegetationMatrices } from "@/lib/planet-hud/vegetation-scatter";
import type { GraphicsTierSettings, PlanetHudManifest, SamplePlotRecord } from "@/lib/planet-hud/types";

function firstMeshFromGltf(scene: { traverse: (cb: (o: unknown) => void) => void }) {
  let geometry: BufferGeometry | null = null;
  let material: Material | null = null;
  scene.traverse((obj) => {
    if (geometry) return;
    if (obj instanceof Mesh) {
      geometry = obj.geometry;
      material = (Array.isArray(obj.material) ? obj.material[0] : obj.material) as Material;
    }
  });
  if (!geometry || !material) throw new Error("Vegetation GLB missing mesh");
  return { geometry, material };
}

function VegetationInstances({
  modelUrl,
  matrices,
  grassWind,
  floraEmissiveIntensity,
}: {
  modelUrl: string;
  matrices: Matrix4[];
  grassWind: boolean;
  floraEmissiveIntensity: number;
}) {
  const { scene } = useGLTF(modelUrl);
  const { geometry, material } = useMemo(() => firstMeshFromGltf(scene), [scene]);
  const meshRef = useRef<InstancedMesh>(null);
  const mat = useMemo(() => {
    const m = (material as MeshStandardMaterial).clone();
    m.emissive.set("#ffffff");
    m.emissiveIntensity = floraEmissiveIntensity;
    if (grassWind) {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = { value: 0 };
        shader.vertexShader = shader.vertexShader.replace(
          "#include <begin_vertex>",
          /* glsl */ `
          #include <begin_vertex>
          float tip = clamp(position.y * 2.5, 0.0, 1.0);
          float sway = sin(uTime * 1.8 + instanceMatrix[3].x * 9.0 + instanceMatrix[3].z * 7.0) * 0.018 * tip;
          transformed.x += sway;
          transformed.z += sway * 0.5;
        `,
        );
        m.userData.shader = shader;
      };
    }
    return m;
  }, [material, grassWind, floraEmissiveIntensity]);

  useEffect(() => {
    mat.emissiveIntensity = floraEmissiveIntensity;
  }, [mat, floraEmissiveIntensity]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
  }, [matrices]);

  useFrame((state) => {
    if (!grassWind) return;
    const shader = (mat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined);
    if (shader?.uniforms.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (matrices.length === 0) return null;

  return <instancedMesh ref={meshRef} args={[geometry, mat, matrices.length]} frustumCulled />;
}

type PlotVegetationInstancerProps = {
  manifest: PlanetHudManifest;
  plot: SamplePlotRecord | null;
  tier: GraphicsTierSettings;
  floraEmissiveIntensity: number;
};

export function PlotVegetationInstancer({
  manifest,
  plot,
  tier,
  floraEmissiveIntensity,
}: PlotVegetationInstancerProps) {
  const treeUrl = vegetationModelUrl(manifest, "tree");
  const grassUrl = vegetationModelUrl(manifest, "grass");

  const treeMatrices = useMemo(() => {
    if (!plot) return [];
    return scatterVegetationMatrices(plot, "tree", tier.plotZoomTrees);
  }, [plot, tier.plotZoomTrees]);

  const grassMatrices = useMemo(() => {
    if (!plot || tier.plotZoomGrassTufts <= 0) return [];
    return scatterVegetationMatrices(plot, "grass", tier.plotZoomGrassTufts);
  }, [plot, tier.plotZoomGrassTufts]);

  if (!plot) return null;

  return (
    <group>
      <VegetationInstances
        modelUrl={treeUrl}
        matrices={treeMatrices}
        grassWind={false}
        floraEmissiveIntensity={floraEmissiveIntensity}
      />
      <VegetationInstances
        modelUrl={grassUrl}
        matrices={grassMatrices}
        grassWind={tier.grassWind}
        floraEmissiveIntensity={floraEmissiveIntensity}
      />
    </group>
  );
}

export function preloadVegetationModels(manifest: PlanetHudManifest) {
  useGLTF.preload(vegetationModelUrl(manifest, "tree"));
  useGLTF.preload(vegetationModelUrl(manifest, "grass"));
}