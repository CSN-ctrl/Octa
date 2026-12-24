import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  Points,
  PointsMaterial,
} from "three";
import { alienFirePalette } from "@/lib/world/canonical-alien-fire";

type AlienCampfireProps = {
  position: [number, number, number];
  cyclePhase: number;
};

const tongueGeo = new ConeGeometry(0.07, 0.42, 5, 1, true);

export function AlienCampfire({ position, cyclePhase }: AlienCampfireProps) {
  const groupRef = useRef<Group>(null);
  const emberRef = useRef<Points>(null);
  const lightRef = useRef<PointLight>(null);
  const tongues = useMemo(() => [0, 1, 2, 3].map((i) => ({ i, angle: i * 1.57 })), []);
  const emberGeo = useMemo(() => {
    const arr = new Float32Array(36);
    for (let i = 0; i < 12; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.25;
      arr[i * 3 + 1] = Math.random() * 0.55;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(arr, 3));
    return geo;
  }, []);

  useFrame((state) => {
    const pal = alienFirePalette(cyclePhase);
    const t = state.clock.elapsedTime;
    const pulse = 0.86 + Math.sin(t * 4.5) * 0.14;
    if (lightRef.current) {
      lightRef.current.color.set(pal.pointLight);
      lightRef.current.intensity = 2.4 * pal.emissiveIntensity * pulse;
    }
    const g = groupRef.current;
    if (g) {
      g.children.forEach((child, idx) => {
        if (!(child instanceof Mesh)) return;
        const m = child.material as MeshStandardMaterial;
        const layer = idx % 3;
        m.color.set(layer === 0 ? pal.core : layer === 1 ? pal.mid : pal.highlight);
        m.emissive.set(pal.mid);
        m.emissiveIntensity = pal.emissiveIntensity * pulse * (1.1 - idx * 0.05);
        child.rotation.y = t * 1.6 + idx;
        child.scale.y = 0.85 + Math.sin(t * 5 + idx) * 0.18;
      });
    }
    if (emberRef.current) {
      emberRef.current.position.y = 0.15 + Math.sin(t * 3) * 0.04;
      const mat = emberRef.current.material as PointsMaterial;
      mat.color.set(pal.highlight);
      mat.opacity = 0.75 * pulse;
    }
  });

  const palette = useMemo(() => alienFirePalette(cyclePhase), [cyclePhase]);

  return (
    <group position={position}>
      <group ref={groupRef} position={[0, 0.08, 0]}>
        {tongues.map(({ i, angle }) => (
          <mesh
            key={i}
            geometry={tongueGeo}
            position={[Math.cos(angle) * 0.06, 0.18, Math.sin(angle) * 0.06]}
            rotation={[0, angle, 0]}
          >
            <meshStandardMaterial
              color={palette.core}
              emissive={palette.mid}
              emissiveIntensity={palette.emissiveIntensity}
              transparent
              opacity={0.92}
              roughness={0.35}
              metalness={0.05}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      <points ref={emberRef} geometry={emberGeo} position={[0, 0.2, 0]}>
        <pointsMaterial
          size={3.2}
          sizeAttenuation={false}
          color={palette.highlight}
          transparent
          opacity={0.8}
          depthWrite={false}
          fog={false}
        />
      </points>
      <pointLight ref={lightRef} distance={14} decay={2} color={palette.pointLight} />
    </group>
  );
}