import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Uniform,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";

type SurfaceSkyAtmosphereProps = {
  cyclePhase: number;
};

const skyVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const skyFragment = /* glsl */ `
uniform sampler2D uDayStrip;
uniform sampler2D uNightStrip;
uniform float uNight;
uniform float uHasTex;
varying vec3 vWorld;

void main() {
  vec3 dir = normalize(vWorld);
  float u = fract(atan(dir.z, dir.x) / 6.28318530718 + 0.5);
  float v = clamp(dir.y * 0.52 + 0.46, 0.04, 0.96);
  vec3 zenith = mix(vec3(0.09, 0.08, 0.17), vec3(0.03, 0.02, 0.06), uNight);
  vec3 fallback = zenith;
  vec3 dayCol = fallback;
  vec3 nightCol = fallback;
  if (uHasTex > 0.5) {
    dayCol = texture2D(uDayStrip, vec2(u, v)).rgb;
    nightCol = texture2D(uNightStrip, vec2(u, v)).rgb;
  }
  float duskBand = smoothstep(0.3, 0.46, uNight) * (1.0 - smoothstep(0.46, 0.7, uNight));
  vec3 col = mix(dayCol, nightCol, uNight);
  vec3 duskBlend = mix(dayCol, nightCol, 0.48);
  vec3 warmVioletHorizon = duskBlend * vec3(0.94, 0.84, 1.14) + vec3(0.04, 0.02, 0.06);
  float horizon = smoothstep(0.12, 0.58, 1.0 - abs(dir.y));
  col = mix(col, warmVioletHorizon, duskBand * horizon * 0.72);
  col = mix(col, mix(dayCol, nightCol, 0.5), duskBand * 0.28);
  float h = dir.y * 0.5 + 0.5;
  col = mix(col, zenith, smoothstep(0.0, 0.22, 1.0 - h) * 0.24);
  gl_FragColor = vec4(col, 1.0);
}
`;

function buildTwinkleStars(count: number): BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cA = new Color("#e8e3ee");
  const cB = new Color("#d0a2ea");
  const cC = new Color("#b8d0ff");
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 68 + Math.random() * 4;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi));
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const pick = Math.random();
    const col = pick < 0.45 ? cA : pick < 0.8 ? cB : cC;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  return geo;
}

export function SurfaceSkyAtmosphere({ cyclePhase }: SurfaceSkyAtmosphereProps) {
  const domeRef = useRef<Mesh>(null);
  const starsRef = useRef<Points>(null);
  const { camera } = useThree();
  const textures = useSaraktWorldTextures();
  const n = nightBlend(cyclePhase);
  const skyMat = useMemo(() => {
    return new ShaderMaterial({
      uniforms: {
        uDayStrip: new Uniform(textures?.v3?.skyDayStrip ?? null),
        uNightStrip: new Uniform(textures?.v3?.skyNightStrip ?? null),
        uNight: new Uniform(n),
        uHasTex: new Uniform(textures?.v3?.skyDayStrip ? 1 : 0),
      },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: BackSide,
      depthWrite: false,
    });
  }, [textures]);

  const domeGeo = useMemo(() => new SphereGeometry(76, 40, 24), []);
  const starGeo = useMemo(() => buildTwinkleStars(5200), []);

  useFrame((state) => {
    const night = nightBlend(cyclePhase);
    skyMat.uniforms.uNight.value = night;
    if (textures?.v3?.skyDayStrip) {
      skyMat.uniforms.uDayStrip.value = textures.v3.skyDayStrip;
      skyMat.uniforms.uNightStrip.value = textures.v3.skyNightStrip;
      skyMat.uniforms.uHasTex.value = 1;
    }
    if (domeRef.current) {
      domeRef.current.position.copy(camera.position);
    }
    if (starsRef.current) {
      starsRef.current.position.copy(camera.position);
      const mat = starsRef.current.material as PointsMaterial;
      mat.opacity = 0.12 + night * 0.86;
      mat.size = 2 + night * 1.8 + Math.sin(state.clock.elapsedTime * 2) * 0.08 * night;
    }
  });

  return (
    <group renderOrder={-3}>
      <mesh ref={domeRef} geometry={domeGeo} material={skyMat} frustumCulled={false} />
      <points ref={starsRef} geometry={starGeo} frustumCulled={false} renderOrder={-2}>
        <pointsMaterial
          vertexColors
          size={2.4}
          sizeAttenuation={false}
          transparent
          opacity={0.2}
          depthWrite={false}
          fog={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}