import { Suspense, lazy } from "react";
import { useAutoscale } from "@/hooks/useAutoscale";
import { isR3fUniverseEnabled } from "@/config/r3f-universe";
import { UNIVERSE_CAMERA_POSITION, type UniversePlanetId } from "@/config/universe-celestials";
import { UniverseGalaxySkeleton } from "@/components/unified-universe/UniverseLoadingSkeleton";

const GalaxyVisualization = lazy(() =>
  import("@/components/GalaxyVisualization").then((m) => ({ default: m.GalaxyVisualization }))
);

const SceneCanvas = lazy(() =>
  import("@/components/three/SceneCanvas").then((m) => ({ default: m.SceneCanvas }))
);

const UniverseGalaxyScene = lazy(() =>
  import("@/components/three/UniverseGalaxyScene").then((m) => ({ default: m.UniverseGalaxyScene }))
);

type UniverseVisualizationProps = {
  onSelectPlanet?: (planetId: UniversePlanetId) => void;
  onSelectCity?: (planetId: UniversePlanetId) => void;
};

/**
 * Landing galaxy viewport — legacy GalaxyVisualization by default (original spiral).
 * Set VITE_USE_R3F_UNIVERSE=true for the R3F Sarakt system scene on this view only.
 * Three.js chunks load after this component mounts (lazy), not on initial route parse.
 */
export function UniverseVisualization({ onSelectPlanet, onSelectCity }: UniverseVisualizationProps = {}) {
  const useR3f = isR3fUniverseEnabled();

  const {
    getFOV,
    getPixelRatio,
    getParticleMultiplier,
    shouldReduceQuality,
  } = useAutoscale({
    baseFOV: 75,
    mobileFOV: 70,
    tabletFOV: 72,
    desktopFOV: 75,
    reduceParticlesOnMobile: true,
    particleReductionFactor: 0.45,
  });

  const vizFallback = (
    <div className="absolute inset-0 flex items-center justify-center bg-black/90">
      <UniverseGalaxySkeleton />
    </div>
  );

  if (!useR3f) {
    return (
      <div className="absolute inset-0 h-full w-full">
        <Suspense fallback={vizFallback}>
          <GalaxyVisualization />
        </Suspense>
      </div>
    );
  }

  const baseParticles = 6000;
  const particleCount = shouldReduceQuality()
    ? Math.floor(baseParticles * getParticleMultiplier())
    : baseParticles;

  return (
    <Suspense fallback={vizFallback}>
      <SceneCanvas
        className="absolute inset-0 h-full w-full"
        fov={getFOV()}
        dpr={[1, getPixelRatio()]}
        cameraPosition={UNIVERSE_CAMERA_POSITION}
      >
        <UniverseGalaxyScene
          particleCount={particleCount}
          enableBloom={!shouldReduceQuality()}
          onSelectPlanet={onSelectPlanet}
          onSelectCity={onSelectCity}
        />
      </SceneCanvas>
    </Suspense>
  );
}