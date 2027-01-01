import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Texture } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { applyInstancedGroundCoverShaders } from "@/lib/planet-hud/vegetation-grass-shader";
import { groundCoverEmissiveForTier } from "@/lib/world/surface-ground-cover-emissive";
import { applyPaintedCanopyNightShaders } from "@/lib/world/sarakt-painted-canopy-shaders";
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
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { placeSparseAccentFloraMatrices } from "@/lib/world/surface-sparse-flora-placement";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";

type InstancedSurfaceFloraProps = {
  cyclePhase: number;
  grassCount: number;
  fernCount: number;
  graphicsTierId: GraphicsTierId;
  trees: TreePlacement[];
};

function createAtlasFloraMaterial(
  color: string,
  albedo: Texture,
  paintedNightFoliage: boolean,
): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color,
    roughness: 1,
    metalness: 0,
    flatShading: false,
  });
  mat.map = albedo;
  mat.transparent = true;
  mat.alphaTest = 0.03;
  mat.side = DoubleSide;
  mat.depthWrite = false;
  mat.fog = false;
  applyInstancedGroundCoverShaders(mat);
  if (paintedNightFoliage) applyPaintedCanopyNightShaders(mat);
  return mat;
}

function createSolidGrassMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ color: "#6d2cdd", roughness: 0.74, side: DoubleSide });
  applyInstancedGroundCoverShaders(mat);
  return mat;
}

export function InstancedSurfaceFlora({
  cyclePhase,
  grassCount,
  fernCount,
  graphicsTierId,
  trees,
}: InstancedSurfaceFloraProps) {
  const reducedMotion = usePrefersReducedMotion();
  const textures = useSaraktWorldTextures();
  const grassRef = useRef<InstancedMesh>(null);
  const fernRef = useRef<InstancedMesh>(null);

  const atlasReady = textures != null;

  const proceduralFernMap = useMemo(() => {
    if (typeof document === "undefined") return null;
    return fernFrondTexture();
  }, []);

  const grassAtlas = textures?.v3?.grassFernAtlas ?? textures?.fernGrass.albedo;
  const fernAtlas = textures?.v3?.grassFernAtlas ?? textures?.fernGrass.albedo;

  const grassMat = useMemo(() => {
    if (textures && grassAtlas) {
      return createAtlasFloraMaterial("#9a8ac8", grassAtlas, false);
    }
    return createSolidGrassMaterial();
  }, [textures, grassAtlas]);

  const fernMat = useMemo(() => {
    if (textures && fernAtlas) {
      return createAtlasFloraMaterial("#a888e8", fernAtlas, false);
    }
    if (!proceduralFernMap) return null;
    const mat = createSolidGrassMaterial();
    mat.color.set("#7f47e1");
    mat.map = proceduralFernMap;
    mat.transparent = true;
    mat.alphaTest = 0.18;
    mat.depthWrite = false;
    return mat;
  }, [textures, fernAtlas, proceduralFernMap]);

  const grassGeo = useMemo(
    () => (atlasReady ? buildAtlasGrassTuftGeometry() : buildGrassTuftGeometry(6)),
    [atlasReady],
  );
  const fernGeo = useMemo(
    () => (atlasReady ? buildAtlasFernRosetteGeometry() : buildFernRosetteGeometry(5)),
    [atlasReady],
  );

  const grassMatrices = useMemo(
    () =>
      placeSparseAccentFloraMatrices(grassCount, {
        seed: 42,
        tier: graphicsTierId,
        species: "grass",
        trees,
      }),
    [grassCount, graphicsTierId, trees],
  );
  const fernMatrices = useMemo(
    () =>
      placeSparseAccentFloraMatrices(fernCount, {
        seed: 81,
        tier: graphicsTierId,
        species: "fern",
        trees,
      }),
    [fernCount, graphicsTierId, trees],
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
    const phase = readSurfaceFrameCyclePhase();
    const n = nightBlend(phase);
    const emissiveHex = floraCrimsonEmissiveHex(phase);
    const { emissiveIntensity, tipGlow } = groundCoverEmissiveForTier(phase, graphicsTierId);
    const t = reducedMotion ? 0 : state.clock.elapsedTime;

    const tickGrassLike = (mat: MeshStandardMaterial, isFern = false) => {
      if (graphicsTierId === "high" && n > 0.35) {
        mat.color
          .set("#7a62a8")
          .lerp(new Color("#554080"), n * 0.38);
        mat.emissive.set("#000000");
        mat.emissiveIntensity = 0;
      } else if (graphicsTierId === "high") {
        mat.color.set("#b8a0e8");
        mat.emissive.set("#000000");
        mat.emissiveIntensity = 0;
      } else {
        mat.color
          .set("#b8a0e8")
          .lerp(new Color("#8a5888"), n * 0.35)
          .lerp(new Color("#9a5060"), n * 0.22);
        mat.emissive.set(emissiveHex);
        mat.emissiveIntensity = emissiveIntensity * (0.28 + n * 0.32);
      }
      const shader = mat.userData.shader as
        | { uniforms: { uTime?: { value: number }; uTipGlow?: { value: number } } }
        | undefined;
      if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = t;
      const tip = mat.userData.tipGlowUniform as { value: number } | undefined;
      const shrubTip =
        graphicsTierId === "high" ? n * (isFern ? 0.3 : 0.38) : tipGlow;
      if (tip) tip.value = shrubTip;
      else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = shrubTip;
    };

    tickGrassLike(grassMat, false);
    if (fernMat) {
      tickGrassLike(fernMat, true);
      const tip = fernMat.userData.tipGlowUniform as { value: number } | undefined;
      const shader = fernMat.userData.shader as { uniforms: { uTipGlow?: { value: number } } } | undefined;
      const fernTip = tipGlow * (graphicsTierId === "high" ? 0.14 : 0.55);
      if (tip) tip.value = fernTip;
      else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = fernTip;
    }
  });

  if (!textures) return null;

  return (
    <group>
      <instancedMesh
        ref={grassRef}
        args={[grassGeo, grassMat, Math.max(grassCount, grassMatrices.length)]}
        frustumCulled={false}
      />
      {fernMat && fernGeo ? (
        <instancedMesh
          ref={fernRef}
          args={[fernGeo, fernMat, Math.max(fernCount, fernMatrices.length)]}
          frustumCulled={false}
        />
      ) : null}
    </group>
  );
}