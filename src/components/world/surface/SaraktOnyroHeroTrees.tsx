import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, DoubleSide, MeshStandardMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { heroGlbForTier, type SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";

const HERO_IDS = ["hero-beech", "hero-oak", "hero-cherry"] as const;
const HERO_MODEL_SCALE = 0.26;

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
      color: "#f4f0fa",
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    });
    const leaf = new MeshStandardMaterial({
      color: "#7f47e1",
      roughness: 0.72,
      transparent: true,
      alphaTest: 0.22,
      side: DoubleSide,
      depthWrite: false,
    });
    applyFoliageWindShader(leaf);
    return { barkMat: bark, leafMat: leaf };
  }, []);

  useEffect(() => {
    if (!textures) return;
    applyAlbedoMap(barkMat, textures.bark.albedo);
    applyAlbedoMap(leafMat, textures.leaf.albedo);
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
    barkMat.color.copy(new Color("#f4f0fa").lerp(new Color("#e8e3ee"), n * 0.35));
    barkMat.emissive.set("#d0a2ea");
    barkMat.emissiveIntensity = n * 0.06;

    leafMat.emissive.set(floraCrimsonEmissiveHex(cyclePhase));
    leafMat.emissiveIntensity = Math.min(
      0.32,
      surfaceFloraEmissiveIntensity(cyclePhase) * (0.22 + n * 0.28),
    );
    const shader = leafMat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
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