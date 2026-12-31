import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, MeshStandardMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import type { SaraktOnyroManifest } from "@/lib/world/sarakt-onyro-manifest";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";
import { surfaceFloraEmissiveIntensity } from "@/lib/world/surface-flora-emissive";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

/** Visible within ~2–12 m of spawn after looking around. */
const ACCENT_SPOTS = [
  { x: SURFACE_SPAWN_X + 4.5, z: SURFACE_SPAWN_Z + 2.2, yaw: 0.5, scale: 0.42 },
  { x: SURFACE_SPAWN_X - 5.8, z: SURFACE_SPAWN_Z + 3.1, yaw: -0.85, scale: 0.38 },
  { x: SURFACE_SPAWN_X + 2.2, z: SURFACE_SPAWN_Z + 8.5, yaw: 1.4, scale: 0.36 },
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
        emissiveIntensity: 0.18,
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
    const phase = readSurfaceFrameCyclePhase();
    const n = nightBlend(phase);
    mat.emissive.set(floraCrimsonEmissiveHex(phase));
    mat.emissiveIntensity = Math.min(0.22, surfaceFloraEmissiveIntensity(phase) * (0.14 + n * 0.18));
    mat.color.copy(new Color("#d0a2ea").lerp(new Color("#c04890"), n * 0.25));
  });

  return (
    <primitive object={clone} position={[x, y, z]} rotation={[0, yaw, 0]} scale={scale} />
  );
}

export function SaraktOnyroAccents({
  cyclePhase,
  manifest,
}: {
  cyclePhase: number;
  manifest: SaraktOnyroManifest | null;
}) {
  const accentUrl = manifest?.accents.find((a) => a.id === "petal-fungus")?.url;
  if (!accentUrl) return null;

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