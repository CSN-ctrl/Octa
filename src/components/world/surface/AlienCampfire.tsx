import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Mesh, MeshStandardMaterial, PointLight, SphereGeometry } from "three";
import { alienFirePalette } from "@/lib/world/canonical-alien-fire";

type AlienCampfireProps = {
  position: [number, number, number];
  cyclePhase: number;
};

export function AlienCampfire({ position, cyclePhase }: AlienCampfireProps) {
  const coreRef = useRef<Mesh>(null);
  const glowRef = useRef<Mesh>(null);
  const lightRef = useRef<PointLight>(null);
  const palette = useMemo(() => alienFirePalette(cyclePhase), [cyclePhase]);
  const coreGeo = useMemo(() => new SphereGeometry(0.22, 8, 8), []);
  const glowGeo = useMemo(() => new SphereGeometry(0.38, 8, 8), []);

  useFrame((state) => {
    const pal = alienFirePalette(cyclePhase);
    const pulse = 0.85 + Math.sin(state.clock.elapsedTime * 4.2) * 0.15;
    const coreMat = coreRef.current?.material;
    if (coreMat && !Array.isArray(coreMat)) {
      const m = coreMat as MeshStandardMaterial;
      m.color.set(pal.core);
      m.emissive.set(pal.mid);
      m.emissiveIntensity = pal.emissiveIntensity * pulse;
    }
    const glowMat = glowRef.current?.material;
    if (glowMat && !Array.isArray(glowMat)) {
      const m = glowMat as MeshStandardMaterial;
      m.color.set(pal.highlight);
      m.emissive.set(pal.highlight);
      m.emissiveIntensity = pal.emissiveIntensity * 0.55 * pulse;
    }
    if (lightRef.current) {
      lightRef.current.color.set(pal.pointLight);
      lightRef.current.intensity = 1.2 * pal.emissiveIntensity * pulse;
    }
  });

  return (
    <group position={position}>
      <mesh ref={coreRef} geometry={coreGeo}>
        <meshStandardMaterial
          color={palette.core}
          emissive={palette.mid}
          emissiveIntensity={palette.emissiveIntensity}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>
      <mesh ref={glowRef} geometry={glowGeo} position={[0, 0.12, 0]}>
        <meshStandardMaterial
          transparent
          opacity={0.55}
          color={palette.highlight}
          emissive={palette.highlight}
          emissiveIntensity={palette.emissiveIntensity * 0.5}
          depthWrite={false}
        />
      </mesh>
      <pointLight ref={lightRef} distance={12} decay={2} color={palette.pointLight} />
    </group>
  );
}