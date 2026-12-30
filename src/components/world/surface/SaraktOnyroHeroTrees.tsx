import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, DoubleSide, MeshStandardMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { applyPaintedBarkShader } from "@/lib/world/sarakt-bark-material-shader";
import {
  applyPaintedCanopyNightShaders,
  syncPaintedCanopyAlbedoUniform,
  updatePaintedCanopyMaterialFrame,
} from "@/lib/world/sarakt-painted-canopy-shaders";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { heroGlbForTier, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";

const HERO_IDS = ["hero-beech", "hero-oak", "hero-cherry"] as const;
const HERO_MODEL_SCALE = 0.26;
const ONYRO_NIGHT_EMISSIVE_CAP = 0.35;

type SaraktOnyroHeroTreesProps = {
  heroes: TreePlacement[];
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
  manifest: SaraktOnyroManifest | null;
};

function OnyroHeroInstance({
  url,
  scale,
  yaw,
  cyclePhase,
  textures,
}: {
  url: string;
  scale: number;
  yaw: number;
  cyclePhase: number;
  textures: ReturnType<typeof useSaraktWorldTextures>;
}) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  const { barkMat, leafMat } = useMemo(() => {
    const bark = new MeshStandardMaterial({
      color: "#f8f6fc",
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
      map: saraktShaderFallbackTexture(),
    });
    applyPaintedBarkShader(bark);
    const leaf = new MeshStandardMaterial({
      color: "#8a5ed8",
      roughness: 0.72,
      transparent: true,
      alphaTest: 0.22,
      side: DoubleSide,
      depthWrite: false,
      map: saraktShaderFallbackTexture(),
    });
    applyFoliageWindShader(leaf);
    applyPaintedCanopyNightShaders(leaf);
    return { barkMat: bark, leafMat: leaf };
  }, []);

  useEffect(() => {
    if (!textures) return;
    applyAlbedoMap(barkMat, textures.bark.albedo);
    applyAlbedoMap(leafMat, textures.leaf.albedo);
    syncPaintedCanopyAlbedoUniform(leafMat, textures.leaf.albedo);
    barkMat.needsUpdate = true;
    leafMat.needsUpdate = true;
  }, [barkMat, leafMat, textures]);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (!("isMesh" in obj) || !(obj as { isMesh?: boolean }).isMesh) return;
      const mesh = obj as import("three").Mesh;
      const name = mesh.name.toLowerCase();
      const isLeaf = name.includes("foliage") || name.includes("leaf");
      mesh.material = isLeaf ? leafMat : barkMat;
      if (isLeaf && mesh.geometry) {
        mesh.renderOrder = 3;
      }
    });
  }, [cloned, barkMat, leafMat]);

  useFrame((state) => {
    const n = nightBlend(cyclePhase);
    barkMat.color.copy(new Color("#f8f6fc").lerp(new Color("#f4f0fa"), n * 0.12));
    barkMat.emissive.set("#000000");
    barkMat.emissiveIntensity = 0;
    updatePaintedCanopyMaterialFrame(
      leafMat,
      cyclePhase,
      ONYRO_NIGHT_EMISSIVE_CAP,
      state.clock.elapsedTime,
    );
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
              textures={textures}
            />
          </group>
        );
      })}
    </group>
  );
}