import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { DoubleSide, MeshStandardMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import {
  heroGlbForTier,
  loadSaraktOnyroManifest,
  type SaraktOnyroManifest,
} from "@/lib/world/sarakt-onyro-manifest";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import { isOctaPrerender } from "@/lib/is-octa-prerender";

const HERO_IDS = ["hero-beech", "hero-oak", "hero-cherry"] as const;

type SaraktOnyroHeroTreesProps = {
  heroes: TreePlacement[];
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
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
      color: "#ece8f4",
      roughness: 0.58,
      metalness: 0.1,
    });
    const leaf = new MeshStandardMaterial({
      color: "#7f47e1",
      roughness: 0.72,
      transparent: true,
      alphaTest: 0.15,
      side: DoubleSide,
      depthWrite: false,
    });
    if (textures) {
      bark.map = textures.bark.albedo;
      bark.normalMap = textures.bark.normal;
      bark.roughnessMap = textures.bark.roughness;
      leaf.map = textures.leaf.albedo;
      leaf.normalMap = textures.leaf.normal;
    }
    applyFoliageWindShader(leaf);
    return { barkMat: bark, leafMat: leaf };
  }, [textures]);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (!("isMesh" in obj) || !(obj as { isMesh?: boolean }).isMesh) return;
      const mesh = obj as import("three").Mesh;
      const name = mesh.name.toLowerCase();
      mesh.material = name.includes("foliage") || name.includes("leaf") ? leafMat : barkMat;
    });
  }, [cloned, barkMat, leafMat]);

  useFrame((state) => {
    leafMat.emissive.set(floraCrimsonEmissiveHex(cyclePhase));
    leafMat.emissiveIntensity = surfaceFloraEmissiveIntensity(cyclePhase);
    const shader = leafMat.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return <primitive object={cloned} scale={scale * 0.42} rotation={[0, yaw, 0]} />;
}

export function SaraktOnyroHeroTrees({
  heroes,
  cyclePhase,
  graphicsTierId,
}: SaraktOnyroHeroTreesProps) {
  const textures = useSaraktWorldTextures();
  const [manifest, setManifest] = useState<SaraktOnyroManifest | null>(null);

  useEffect(() => {
    if (isOctaPrerender()) return;
    let cancelled = false;
    loadSaraktOnyroManifest()
      .then((m) => {
        if (!cancelled) setManifest(m);
      })
      .catch(() => {
        if (!cancelled) setManifest(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!manifest || isOctaPrerender()) return null;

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