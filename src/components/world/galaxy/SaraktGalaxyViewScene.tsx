import { Html, OrbitControls, Stars } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, Group, Mesh, Vector3 } from "three";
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

/** Default galaxy framing — left-foreground prime, right-midground Zythera (labels stay separated). */
function galaxyPlanetLayout(star: [number, number, number]) {
  const [sx, , sz] = star;
  const primePos = new Vector3(sx + 0.98, 0.06, sz - 0.78);
  const zytheraPos = new Vector3(sx - 1.08, -0.1, sz + 1.12);
  const primeLabelPos = primePos.clone().add(new Vector3(0, 0.52, 0));
  const zytheraLabelPos = zytheraPos.clone().add(new Vector3(0.62, -0.48, 0));
  return { primePos, zytheraPos, primeLabelPos, zytheraLabelPos };
}

export function SaraktGalaxyViewScene({
  cyclePhase,
  active,
  onLandSaraktPrime,
}: SaraktGalaxyViewSceneProps) {
  const starGroup = useRef<Group>(null);
  const primeRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const dayNight = useMemo(() => snapshotDayNight(cyclePhase), [cyclePhase]);

  const layout = useMemo(() => galaxyPlanetLayout(SARAKT_STAR_POSITION), []);
  const orbitTarget = useMemo(() => new Vector3(...SARAKT_STAR_POSITION), []);

  useEffect(() => {
    if (!active) return;
    camera.position.set(3.15, 1.35, 2.85);
    camera.lookAt(orbitTarget);
  }, [active, camera, orbitTarget]);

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
          <meshBasicMaterial color="#7f47e1" transparent opacity={0.35} side={DoubleSide} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={SARAKT_STAR_POSITION}>
          <ringGeometry args={[ZYTHERA_ORBIT * 0.95, ZYTHERA_ORBIT * 1.02, 64]} />
          <meshBasicMaterial color="#282334" transparent opacity={0.25} side={DoubleSide} />
        </mesh>
      </group>

      <mesh
        ref={primeRef}
        position={layout.primePos}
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
      </mesh>

      <mesh position={layout.zytheraPos}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color="#241a30" emissive="#3d3550" emissiveIntensity={0.2} />
      </mesh>

      <Html
        center
        position={layout.primeLabelPos}
        occlude={false}
        zIndexRange={[10, 0]}
        distanceFactor={12}
        style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
      >
        <GalaxyPlanetLabel
          variant="active"
          title="Sarakt Prime · Phase 1 (Active — Click to land)"
          testId="galaxy-sarakt-prime-label"
        />
      </Html>

      <Html
        center
        position={layout.zytheraLabelPos}
        occlude={false}
        zIndexRange={[10, 0]}
        distanceFactor={12}
        style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
      >
        <GalaxyPlanetLabel
          variant="locked"
          title="Zythera · Locked"
          subtitle={`(${ZYTHERA_PHASE1_LOCK_COPY})`}
          testId="galaxy-zythera-locked-label"
        />
      </Html>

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