import { Html, OrbitControls, Stars } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group, Mesh, Vector3 } from "three";
import {
  SARAKT_STAR,
  SARAKT_STAR_POSITION,
  SARAKT_PRIME_ORBIT_RADIUS,
} from "@/config/universe-celestials";
import { cosmicBackdropColor, snapshotDayNight } from "@/lib/planet-hud/day-night-cycle";
import { GalaxyPlanetLabel } from "@/components/world/galaxy/GalaxyPlanetLabel";
import { ZYTHERA_PHASE1_LOCK_COPY } from "@/lib/world/phase1-planet-catalog";

type SaraktGalaxyViewSceneProps = {
  cyclePhase: number;
  active: boolean;
  onLandSaraktPrime: () => void;
};

const ZYTHERA_ORBIT = 1.15;

export function SaraktGalaxyViewScene({
  cyclePhase,
  active,
  onLandSaraktPrime,
}: SaraktGalaxyViewSceneProps) {
  const starGroup = useRef<Group>(null);
  const primeRef = useRef<Mesh>(null);
  const dayNight = useMemo(() => snapshotDayNight(cyclePhase), [cyclePhase]);

  const primePos = useMemo(() => {
    const [sx, , sz] = SARAKT_STAR_POSITION;
    return new Vector3(sx + SARAKT_PRIME_ORBIT_RADIUS, 0, sz);
  }, []);

  const zytheraPos = useMemo(() => {
    const [sx, , sz] = SARAKT_STAR_POSITION;
    return new Vector3(sx - ZYTHERA_ORBIT * 0.7, 0.25, sz + ZYTHERA_ORBIT);
  }, []);

  const orbitTarget = useMemo(() => new Vector3(...SARAKT_STAR_POSITION), []);

  useFrame((state) => {
    if (!active) return;
    if (starGroup.current) {
      starGroup.current.rotation.y = state.clock.elapsedTime * 0.06;
    }
    if (primeRef.current) {
      primeRef.current.rotation.y += 0.004;
    }
  });

  if (!active) return null;

  return (
    <>
      <color attach="background" args={[dayNight.backdropColor]} />
      <fog attach="fog" args={["#09080c", 8, 48]} />
      <Stars radius={80} depth={50} count={5000} factor={3} saturation={0.15} fade speed={0.4} />
      <ambientLight intensity={0.35} />
      <pointLight
        position={SARAKT_STAR_POSITION}
        intensity={2.4}
        color={SARAKT_STAR.color}
        distance={20}
      />

      <group ref={starGroup}>
        <mesh position={SARAKT_STAR_POSITION}>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshStandardMaterial
            color={SARAKT_STAR.color}
            emissive={SARAKT_STAR.emissive}
            emissiveIntensity={2}
          />
        </mesh>

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={SARAKT_STAR_POSITION}>
          <ringGeometry
            args={[SARAKT_PRIME_ORBIT_RADIUS * 0.92, SARAKT_PRIME_ORBIT_RADIUS * 1.02, 64]}
          />
          <meshBasicMaterial color="#7f47e1" transparent opacity={0.35} side={2} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={SARAKT_STAR_POSITION}>
          <ringGeometry args={[ZYTHERA_ORBIT * 0.95, ZYTHERA_ORBIT * 1.02, 64]} />
          <meshBasicMaterial color="#282334" transparent opacity={0.25} side={2} />
        </mesh>

        <mesh
          ref={primeRef}
          position={primePos}
          onClick={(e) => {
            e.stopPropagation();
            onLandSaraktPrime();
          }}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "default";
          }}
        >
          <sphereGeometry args={[0.11, 20, 20]} />
          <meshStandardMaterial color="#1a1424" emissive="#7f47e1" emissiveIntensity={0.85} />
          <Html
            distanceFactor={10}
            position={[0, 0.28, 0]}
            center
            transform
            sprite={false}
            style={{ pointerEvents: "none" }}
          >
            <GalaxyPlanetLabel
              variant="active"
              title="Sarakt Prime · Phase 1 (Active — Click to land)"
              testId="galaxy-sarakt-prime-label"
            />
          </Html>
        </mesh>

        <mesh position={zytheraPos}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#241a30" emissive="#3d3550" emissiveIntensity={0.2} />
          <Html
            distanceFactor={10}
            position={[0, 0.24, 0]}
            center
            transform
            sprite={false}
            style={{ pointerEvents: "none" }}
          >
            <GalaxyPlanetLabel
              variant="locked"
              title="Zythera · Locked"
              subtitle={`(${ZYTHERA_PHASE1_LOCK_COPY})`}
              testId="galaxy-zythera-locked-label"
            />
          </Html>
        </mesh>
      </group>

      <OrbitControls
        enablePan={false}
        minDistance={2.5}
        maxDistance={14}
        target={orbitTarget}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  );
}