import { Html, OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AdditiveBlending, DoubleSide, Group, Mesh, ShaderMaterial, Uniform } from "three";
import {
  SARAKT_STAR,
  SARAKT_STAR_POSITION,
  SARAKT_PRIME_ORBIT_RADIUS,
} from "@/config/universe-celestials";
import { ZYTHERA_PHASE1_LOCK_COPY } from "@/lib/world/phase1-planet-catalog";
import { snapshotDayNight } from "@/lib/planet-hud/day-night-cycle";
import { galaxyViewLayout } from "@/lib/world/galaxy-view-framing";
import { GalaxyPlanetLabel } from "@/components/world/galaxy/GalaxyPlanetLabel";
import { GalaxyCinematicBackdrop } from "@/components/world/galaxy/GalaxyCinematicBackdrop";
import { WorldScenePostProcessing } from "@/components/world/WorldScenePostProcessing";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { WorldRendererTone } from "@/components/world/WorldRendererTone";
import {
  GALAXY_PRIME_SHADER_KEY,
  createZytheraPlanetMaterial,
  galaxyPrimeFragmentShader,
  galaxyPrimeVertexShader,
} from "@/components/world/galaxy/shaders/galaxy-planet-shaders";

const PRIME_SPHERE_RADIUS = 0.22;
const ZYTHERA_SPHERE_RADIUS = 0.16;
const ZYTHERA_ORBIT = 1.15;

type SaraktGalaxyViewSceneProps = {
  cyclePhase: number;
  active: boolean;
  onLandSaraktPrime: () => void;
  graphicsTierId: GraphicsTierId;
};

export function SaraktGalaxyViewScene({
  cyclePhase,
  active,
  onLandSaraktPrime,
  graphicsTierId,
}: SaraktGalaxyViewSceneProps) {
  const starGroup = useRef<Group>(null);
  const primeRef = useRef<Mesh>(null);
  const primeShaderRef = useRef<ShaderMaterial>(null);
  const primeUniforms = useMemo(() => ({ uTime: new Uniform(0) }), []);
  const zytheraMat = useMemo(() => createZytheraPlanetMaterial(), []);
  const { camera, size } = useThree();
  const dayNight = useMemo(() => snapshotDayNight(cyclePhase), [cyclePhase]);
  const aspect = size.width / Math.max(size.height, 1);

  const layout = useMemo(
    () => galaxyViewLayout(SARAKT_STAR_POSITION, aspect),
    [aspect],
  );
  const orbitTarget = layout.orbitTarget;

  useEffect(() => {
    if (!active) return;
    camera.position.copy(layout.cameraPosition);
    camera.lookAt(orbitTarget);
  }, [active, camera, layout.cameraPosition, orbitTarget]);

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    const w = window as unknown as {
      __SARAKT_GALAXY_PRIME_MAT__?: () => Record<string, unknown>;
    };
    w.__SARAKT_GALAXY_PRIME_MAT__ = () => {
      const mesh = primeRef.current;
      const attached = mesh?.material;
      return {
        meshName: mesh?.name ?? null,
        meshType: mesh?.type ?? null,
        materialType: primeShaderRef.current?.type ?? null,
        materialName: primeShaderRef.current?.name ?? null,
        shaderCacheKey: primeShaderRef.current?.customProgramCacheKey?.() ?? GALAXY_PRIME_SHADER_KEY,
        attachedMaterialType:
          attached && typeof attached === "object" && "type" in attached
            ? (attached as { type: string }).type
            : null,
      };
    };
    return () => {
      delete w.__SARAKT_GALAXY_PRIME_MAT__;
    };
  }, [active]);

  useFrame((state) => {
    if (!active) return;
    if (starGroup.current) {
      starGroup.current.rotation.y = state.clock.elapsedTime * 0.06;
    }
    if (primeRef.current) {
      primeRef.current.rotation.y += 0.004;
    }
    const primeMat = primeShaderRef.current;
    if (primeMat?.uniforms.uTime) {
      primeMat.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  if (!active) return null;

  return (
    <>
      <WorldRendererTone active={active} cyclePhase={cyclePhase} />
      <WorldScenePostProcessing
        enabled={active}
        graphicsTierId={graphicsTierId}
        cyclePhase={cyclePhase}
      />
      <color attach="background" args={[dayNight.backdropColor]} />
      <fog attach="fog" args={["#06040c", 6, 44]} />
      <GalaxyCinematicBackdrop />
      <ambientLight intensity={0.35} />
      <pointLight
        position={SARAKT_STAR_POSITION}
        intensity={2.6}
        color={SARAKT_STAR.color}
        distance={22}
      />
      <directionalLight position={[4, 6, 2]} intensity={0.55} color="#d0a2ea" />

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

      <group position={layout.primePos}>
        <mesh
          ref={primeRef}
          name="SaraktGalaxyPrime"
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
          <sphereGeometry args={[PRIME_SPHERE_RADIUS, 48, 48]} />
          <shaderMaterial
            ref={primeShaderRef}
            attach="material"
            uniforms={primeUniforms}
            vertexShader={galaxyPrimeVertexShader}
            fragmentShader={galaxyPrimeFragmentShader}
            customProgramCacheKey={() => GALAXY_PRIME_SHADER_KEY}
            name="SaraktGalaxyPrimeShader"
          />
        </mesh>
        <mesh scale={1.12}>
          <sphereGeometry args={[PRIME_SPHERE_RADIUS, 32, 32]} />
          <meshBasicMaterial
            color="#c91f5a"
            transparent
            opacity={0.22}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh rotation={[1.15, 0.4, 0.2]}>
          <ringGeometry args={[PRIME_SPHERE_RADIUS * 1.55, PRIME_SPHERE_RADIUS * 1.72, 64]} />
          <meshBasicMaterial color="#d0a2ea" transparent opacity={0.28} side={DoubleSide} />
        </mesh>
        <Html
          center
          position={layout.primeLabelOffset}
          occlude={false}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <GalaxyPlanetLabel
            variant="active"
            title="Sarakt Prime · Phase 1"
            subtitle="Active — Click to explore"
            testId="galaxy-sarakt-prime-label"
          />
        </Html>
      </group>

      <group position={layout.zytheraPos}>
        <mesh>
          <sphereGeometry args={[ZYTHERA_SPHERE_RADIUS, 40, 40]} />
          <primitive object={zytheraMat} attach="material" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ZYTHERA_SPHERE_RADIUS * 1.35, ZYTHERA_SPHERE_RADIUS * 1.48, 48]} />
          <meshBasicMaterial color="#524868" transparent opacity={0.45} side={DoubleSide} />
        </mesh>
        <Html
          center
          position={layout.zytheraLabelOffset}
          occlude={false}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: "none" }}
        >
          <GalaxyPlanetLabel
            variant="locked"
            title="Zythera · Locked"
            subtitle={ZYTHERA_PHASE1_LOCK_COPY}
            testId="galaxy-zythera-locked-label"
          />
        </Html>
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