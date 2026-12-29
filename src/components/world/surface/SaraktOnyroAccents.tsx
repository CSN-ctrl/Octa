import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { MeshStandardMaterial } from "three";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import {
  loadSaraktOnyroManifest,
  type SaraktOnyroManifest,
} from "@/lib/world/sarakt-onyro-manifest";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { isOctaPrerender } from "@/lib/is-octa-prerender";

const ACCENT_SPOTS = [
  { x: -18, z: 12, yaw: 0.6, scale: 0.55 },
  { x: 22, z: -16, yaw: -1.1, scale: 0.48 },
];

function PetalFungusAccent({
  url,
  x,
  z,
  yaw,
  scale,
  cyclePhase,
}: {
  url: string;
  x: number;
  z: number;
  yaw: number;
  scale: number;
  cyclePhase: number;
}) {
  const y = surfaceTerrainHeight(x, z);
  const { scene } = useGLTF(url);
  const clone = useMemo(() => scene.clone(true), [scene]);
  const mat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: "#d0a2ea",
        roughness: 0.52,
        emissive: "#c04890",
        emissiveIntensity: 0.2,
      }),
    [],
  );

  useEffect(() => {
    clone.traverse((obj) => {
      if (!("isMesh" in obj) || !(obj as { isMesh?: boolean }).isMesh) return;
      (obj as import("three").Mesh).material = mat;
    });
  }, [clone, mat]);

  useFrame(() => {
    mat.emissive.set(floraCrimsonEmissiveHex(cyclePhase));
    mat.emissiveIntensity = surfaceFloraEmissiveIntensity(cyclePhase) * 1.35;
  });

  return (
    <primitive object={clone} position={[x, y, z]} rotation={[0, yaw, 0]} scale={scale} />
  );
}

export function SaraktOnyroAccents({ cyclePhase }: { cyclePhase: number }) {
  const [accentUrl, setAccentUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOctaPrerender()) return;
    loadSaraktOnyroManifest().then((m: SaraktOnyroManifest) => {
      const fungus = m.accents.find((a) => a.id === "petal-fungus");
      setAccentUrl(fungus?.url ?? null);
    });
  }, []);

  if (!accentUrl || isOctaPrerender()) return null;

  return (
    <group>
      {ACCENT_SPOTS.map((spot, i) => (
        <PetalFungusAccent
          key={i}
          url={accentUrl}
          x={spot.x}
          z={spot.z}
          yaw={spot.yaw}
          scale={spot.scale}
          cyclePhase={cyclePhase}
        />
      ))}
    </group>
  );
}