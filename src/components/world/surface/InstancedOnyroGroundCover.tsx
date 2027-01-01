import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { applyInstancedGroundCoverShaders } from "@/lib/planet-hud/vegetation-grass-shader";
import { groundCoverEmissiveForTier } from "@/lib/world/surface-ground-cover-emissive";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import type { SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { placeSurfaceFloraMatrices } from "@/lib/world/surface-flora-placement";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";

type InstancedOnyroGroundCoverProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
  grassCount: number;
  fernCount: number;
  manifest: SaraktOnyroManifest;
};

function pickGroundUrl(
  manifest: SaraktOnyroManifest,
  species: string,
  tier: GraphicsTierId,
): string | undefined {
  const row = manifest.groundCover.find((g) => g.species === species);
  if (!row) return undefined;
  if (tier === "low") return row.lod.low ?? row.lod.high;
  return row.lod.high ?? row.lod.low;
}

function geometryFromGlb(root: Object3D, name: string): BufferGeometry | null {
  const clone = root.clone(true);
  let found: BufferGeometry | null = null;
  clone.traverse((obj) => {
    if (found) return;
    if (!(obj as Mesh).isMesh) return;
    const mesh = obj as Mesh;
    if (mesh.geometry) {
      found = mesh.geometry.clone();
      found.name = name;
      found.computeBoundingSphere();
    }
  });
  return found;
}

function createGroundMat(
  color: string,
  textures: ReturnType<typeof useSaraktWorldTextures>,
  kind: "grass" | "fern",
): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color,
    roughness: 0.74,
    transparent: true,
    alphaTest: 0.12,
    side: DoubleSide,
    depthWrite: false,
  });
  if (textures?.fernGrass.albedo) {
    applyAlbedoMap(mat, textures.fernGrass.albedo);
    mat.color.set(kind === "grass" ? "#6d2cdd" : "#7f47e1");
  }
  applyInstancedGroundCoverShaders(mat);
  return mat;
}

function InstancedSpecies({
  url,
  count,
  seed,
  tier,
  cyclePhase,
  textures,
  mat,
  species,
}: {
  url: string;
  count: number;
  seed: number;
  tier: GraphicsTierId;
  cyclePhase: number;
  textures: ReturnType<typeof useSaraktWorldTextures>;
  mat: MeshStandardMaterial;
  species: "grass" | "fern";
}) {
  const { scene } = useGLTF(url);
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => geometryFromGlb(scene, species) ?? null, [scene, species]);

  const matrices = useMemo(
    () =>
      placeSurfaceFloraMatrices(count, {
        seed,
        tier,
        species,
        intimateSpawnFraction: species === "grass" ? 0.28 : 0.22,
        nearSpawnFraction: species === "grass" ? 0.54 : 0.48,
      }),
    [count, seed, tier, species],
  );

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh || !geo) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    mesh.computeBoundingSphere();
  }, [matrices, geo]);

  useFrame((state) => {
    const phase = readSurfaceFrameCyclePhase();
    const { emissiveIntensity, tipGlow } = groundCoverEmissiveForTier(phase, tier);
    mat.emissive.set(floraCrimsonEmissiveHex(phase));
    mat.emissiveIntensity = emissiveIntensity;
    const shader = mat.userData.shader as
      | { uniforms: { uTime?: { value: number }; uTipGlow?: { value: number } } }
      | undefined;
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
    const tip = mat.userData.tipGlowUniform as { value: number } | undefined;
    if (tip) tip.value = tipGlow;
    else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = tipGlow;
  });

  if (!geo || count <= 0) return null;

  return (
    <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} renderOrder={2} />
  );
}

export function InstancedOnyroGroundCover({
  cyclePhase,
  graphicsTierId,
  grassCount,
  fernCount,
  manifest,
}: InstancedOnyroGroundCoverProps) {
  const textures = useSaraktWorldTextures();
  const grassUrl = pickGroundUrl(manifest, "feather-grass", graphicsTierId);
  const fernUrl = pickGroundUrl(manifest, "cow-parsley", graphicsTierId);

  const grassMat = useMemo(() => createGroundMat("#6d2cdd", textures, "grass"), [textures]);
  const fernMat = useMemo(() => createGroundMat("#7f47e1", textures, "fern"), [textures]);

  if (!grassUrl || !fernUrl) return null;

  return (
    <group>
      <InstancedSpecies
        url={grassUrl}
        count={grassCount}
        seed={42}
        tier={graphicsTierId}
        cyclePhase={cyclePhase}
        textures={textures}
        mat={grassMat}
        species="grass"
      />
      <InstancedSpecies
        url={fernUrl}
        count={fernCount}
        seed={81}
        tier={graphicsTierId}
        cyclePhase={cyclePhase}
        textures={textures}
        mat={fernMat}
        species="fern"
      />
    </group>
  );
}
