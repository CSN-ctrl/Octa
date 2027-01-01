import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, FogExp2, Mesh, ShaderMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { SurfaceCameraPortal } from "@/components/world/surface/SurfaceCameraPortal";
import { buildHorizonRidgelineScreenProfile } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import {
  perspectiveCameraAspect,
  perspectiveCameraFovRad,
} from "@/lib/world/surface-perspective-camera";

type SurfaceHorizonRidgelinesProps = {
  cyclePhase: number;
  graphicsTierId?: GraphicsTierId;
};

const ridgeVertex = /* glsl */ `
varying float vLocalY;
varying float vVertexAlpha;
attribute float alpha;
uniform float uPeakY;
void main() {
  vLocalY = position.y;
  vVertexAlpha = alpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ridgeFragment = /* glsl */ `
uniform vec3 uBandColor;
uniform vec3 uFogColor;
uniform float uPeakY;
uniform float uOpacity;
varying float vLocalY;
varying float vVertexAlpha;
void main() {
  float crest = smoothstep(uPeakY * 0.38, uPeakY * 0.94, vLocalY);
  float topFade = 1.0 - smoothstep(uPeakY * 0.48, uPeakY * 0.96, vLocalY);
  float a = vVertexAlpha * crest * topFade * uOpacity;
  vec3 col = mix(uFogColor, uBandColor, 0.22 + crest * 0.55);
  col = mix(col, uFogColor, (1.0 - topFade) * 0.96);
  if (a < 0.02) discard;
  gl_FragColor = vec4(col, a);
}
`;

function HorizonRidgelineBand({
  cyclePhase,
  graphicsTierId = "medium",
}: SurfaceHorizonRidgelinesProps) {
  const meshRef = useRef<Mesh>(null);
  const { camera, scene } = useThree();
  const n = nightBlend(cyclePhase);
  const nightColor = useMemo(() => new Color("#34315a"), []);
  const fogScratch = useMemo(() => new Color("#7a58b8"), []);

  const peakY = graphicsTierId === "high" ? 0.48 : 0.36;
  const geo = useMemo(() => buildHorizonRidgelineScreenProfile(1, peakY), [peakY]);

  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uBandColor: { value: new Color("#07031a") },
          uFogColor: { value: new Color("#7a58b8") },
          uPeakY: { value: peakY },
          uOpacity: { value: 0.98 },
        },
        vertexShader: ridgeVertex,
        fragmentShader: ridgeFragment,
        transparent: true,
        depthWrite: false,
        depthTest: true,
      }),
    [peakY],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dist = 96;
    const vFov = perspectiveCameraFovRad(camera);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * perspectiveCameraAspect(camera));
    const pitch = camera.rotation.x;
    const pitchLift = Math.min(1, Math.max(0, (pitch + 0.04) / 0.28));
    const horizonScreen = 0.405 - pitchLift * 0.11;
    const bandHeight = (graphicsTierId === "high" ? 0.14 : 0.09) * (1.0 - pitchLift * 0.35);
    const bandTopScreen = horizonScreen + bandHeight;
    const bandBotScreen = horizonScreen - 0.02;
    const centerScreen = (bandTopScreen + bandBotScreen) * 0.5;
    const thetaY = (centerScreen - 0.5) * vFov;
    const localY = Math.tan(thetaY) * dist;
    const planeW = Math.tan(hFov / 2) * dist * 2.95;
    const bandFrac = bandTopScreen - bandBotScreen;
    const planeHScale = graphicsTierId === "high" ? 1.35 : 1.05;
    const planeH = Math.max(2.8, Math.tan(bandFrac * vFov) * dist * planeHScale);

    mesh.position.set(0, localY, -dist);
    mesh.scale.set(planeW, planeH, 1);

    const elevateFade = 1 - pitchLift * 0.94;

    fogScratch.set("#9a78c8");
    if (scene.fog instanceof FogExp2) {
      fogScratch.copy(scene.fog.color);
    }
    mat.uniforms.uFogColor.value.copy(fogScratch);
    mat.uniforms.uBandColor.value.set("#07031a").lerp(nightColor, n * 0.88);
    mat.uniforms.uPeakY.value = peakY;
    mat.uniforms.uOpacity.value = 0.96 * elevateFade;
  });

  return (
    <mesh ref={meshRef} geometry={geo} material={mat} frustumCulled={false} renderOrder={1} />
  );
}

/** Jagged horizon band at the painted sky line — depth-tested vs terrain/trees. */
export function SurfaceHorizonRidgelines({
  cyclePhase,
  graphicsTierId = "medium",
}: SurfaceHorizonRidgelinesProps) {
  return (
    <SurfaceCameraPortal>
      <HorizonRidgelineBand cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
    </SurfaceCameraPortal>
  );
}