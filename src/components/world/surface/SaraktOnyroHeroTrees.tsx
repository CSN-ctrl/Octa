import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, MeshStandardMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { applyPaintedBarkShader } from "@/lib/world/sarakt-bark-material-shader";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";
import { usePaintedCanopyMaterial } from "@/lib/world/sarakt-painted-canopy-material";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { heroGlbForTier, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";

const HERO_IDS = ["hero-beech", "hero-oak", "hero-cherry"] as const;
const HERO_MODEL_SCALE = 0.26;

function onyroNightEmissiveScale(tier: GraphicsTierId): number {
  return tier === "high" ? 1.52 : 0.72;
}

type SaraktOnyroHeroTreesProps = {
  heroes: TreePlacement[];
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
  manifest: SaraktOnyroManifest | null;
};

function assignMeshMaterial(mesh: import("three").Mesh, barkMat: MeshStandardMaterial, leafMat: MeshStandardMaterial) {
  const name = mesh.name.toLowerCase();
  const isBark =
    name.includes("bark") || name.includes("trunk") || name.includes("stem");
  const isFoliage = name.includes("foliage") || name.includes("leaf") || name.includes("crown");
  const mat = isBark && !isFoliage ? barkMat : leafMat;
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map(() => mat);
  } else {
    mesh.material = mat;
  }
  if (!isBark) mesh.renderOrder = 3;
}

function OnyroHeroInstance({
  url,
  scale,
  yaw,
  cyclePhase,
  graphicsTierId,
  textures,
}: {
  url: string;
  scale: number;
  yaw: number;
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
  textures: ReturnType<typeof useSaraktWorldTextures>;
}) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);

  const barkMat = useMemo(() => {
    const bark = new MeshStandardMaterial({
      color: "#d8d0e4",
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
      map: saraktShaderFallbackTexture(),
    });
    applyPaintedBarkShader(bark);
    return bark;
  }, []);

  const canopyAtlas = textures?.v3?.foliageCanopyAtlas ?? textures?.leaf.albedo ?? null;
  const canopyTint = textures?.v3?.foliageCanopyAtlasTint ?? canopyAtlas;
  const leafMat = usePaintedCanopyMaterial(
    canopyAtlas,
    canopyTint,
    cyclePhase,
    onyroNightEmissiveScale(graphicsTierId),
  );

  useEffect(() => {
    if (!textures) return;
    applyAlbedoMap(barkMat, textures.bark.albedo);
    barkMat.needsUpdate = true;
  }, [barkMat, textures]);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (!("isMesh" in obj) || !(obj as { isMesh?: boolean }).isMesh) return;
      assignMeshMaterial(obj as import("three").Mesh, barkMat, leafMat);
    });
  }, [cloned, barkMat, leafMat]);

  useFrame(() => {
    const n = nightBlend(cyclePhaseRef.current);
    barkMat.color.copy(new Color("#d8d0e4").lerp(new Color("#c8c0d8"), n * 0.12));
    barkMat.emissive.set("#000000");
    barkMat.emissiveIntensity = 0;
  });

  return <primitive object={cloned} scale={scale * HERO_MODEL_SCALE} rotation={[0, yaw, 0]} />;
}

export function SaraktOnyroHeroTrees({
  heroes,
  cyclePhase,
  graphicsTierId,
  manifest,
}: SaraktOnyroHeroTreesProps) {
  const textures = useSaraktWorldTextures();

  if (!manifest) return null;

  return (
    <group>
      {heroes.map((t, i) => {
        const heroId = HERO_IDS[i % HERO_IDS.length];
        const hero = manifest.heroes.find((h) => h.id === heroId);
        const url = hero ? heroGlbForTier(hero, graphicsTierId) : undefined;
        if (!url) return null;
        return (
          <group key={`onyro-hero-${heroId}-${i}`} position={[t.x, t.y, t.z]}>
            <OnyroHeroInstance
              url={url}
              scale={t.scale ?? 1.15}
              yaw={t.yaw ?? 0}
              cyclePhase={cyclePhase}
              graphicsTierId={graphicsTierId}
              textures={textures}
            />
          </group>
        );
      })}
    </group>
  );
}