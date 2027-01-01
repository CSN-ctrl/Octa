import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, DoubleSide, FogExp2, Mesh, ShaderMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildDistantMountainRingGeometry } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import { useSaraktHorizonLayerVisible } from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";

type SurfaceDistantMountainsProps = {
  cyclePhase: number;
};

const fogScratch = new Color();

const mountainVertex = /* glsl */ `
  attribute vec3 color;
  varying vec3 vColor;
  varying float vFogDepth;
  void main() {
    vColor = color;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vFogDepth = -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const mountainFragment = /* glsl */ `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uNight;
  varying vec3 vColor;
  varying float vFogDepth;
  void main() {
    vec3 ridge = vColor * vec3(0.92, 0.88, 1.02);
    vec3 topLift = mix(ridge, vec3(0.78, 0.65, 0.96), smoothstep(0.35, 0.92, vColor.b));
    vec3 topRim = mix(topLift, vec3(0.85, 0.72, 1.0), smoothstep(0.78, 1.0, vColor.b) * 0.85);
    vec3 col = mix(topRim, vec3(0.1, 0.08, 0.14), uNight * 0.82);
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    float peakLift = smoothstep(0.5, 1.0, vColor.b);
    fogFactor = mix(fogFactor, fogFactor * 0.22, peakLift);
    fogFactor = mix(fogFactor, fogFactor * 0.12, peakLift);
    fogFactor = clamp(fogFactor, 0.0, 0.22);
    col = mix(col, uFogColor, fogFactor);
    float skyRim = smoothstep(0.58, 0.96, vColor.b);
    col = mix(col, uFogColor, skyRim * (0.62 + uNight * 0.18));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** World-space distant mountain ring — depth-tested, fogged, behind terrain/trees. */
export function SurfaceDistantMountains({ cyclePhase }: SurfaceDistantMountainsProps) {
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  const visible = useSaraktHorizonLayerVisible("mountains");
  const meshRef = useRef<Mesh>(null);
  const geo = useMemo(() => buildDistantMountainRingGeometry(142, 88, 1.8, 7.2), []);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uFogColor: { value: new Color("#7a58b8") },
          uFogDensity: { value: 0.028 },
          uNight: { value: 0 },
        },
        vertexShader: mountainVertex,
        fragmentShader: mountainFragment,
        fog: false,
        depthTest: true,
        depthWrite: true,
        side: DoubleSide,
      }),
    [],
  );

  useFrame(({ scene }) => {
    const n = nightBlend(cyclePhaseRef.current);
    fogScratch.set("#7a58b8");
    let fogDensity = 0.028;
    if (scene.fog instanceof FogExp2) {
      fogScratch.copy(scene.fog.color);
      fogDensity = scene.fog.density;
    }
    mat.uniforms.uFogColor.value.copy(fogScratch);
    mat.uniforms.uFogDensity.value = fogDensity * (0.65 + n * 0.35);
    mat.uniforms.uNight.value = n;
  });

  if (!visible) return null;

  return (
    <mesh
      ref={meshRef}
      geometry={geo}
      material={mat}
      frustumCulled={false}
      renderOrder={0}
      receiveShadow={false}
      castShadow={false}
    />
  );
}