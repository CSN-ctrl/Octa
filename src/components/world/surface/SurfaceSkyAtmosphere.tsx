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
import {
  duskHorizonStrength,
  skyNightBlend,
  starfieldIntensity,
} from "@/lib/planet-hud/day-night-cycle";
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
uniform float uDusk;
uniform float uHasTex;
varying vec3 vWorld;

void main() {
  vec3 dir = normalize(vWorld);
  if (dir.y < 0.03) discard;
  float u = fract(atan(dir.z, dir.x) / 6.28318530718 + 0.5);
  float v = clamp(dir.y * 0.52 + 0.46, 0.04, 0.96);
  vec3 zenith = mix(vec3(0.09, 0.08, 0.17), vec3(0.03, 0.02, 0.06), uNight);
  vec3 dayCol = zenith;
  vec3 nightCol = zenith;
  if (uHasTex > 0.5) {
    dayCol = texture2D(uDayStrip, vec2(u, v)).rgb;
    nightCol = texture2D(uNightStrip, vec2(u, v)).rgb;
    float skyPlanet = smoothstep(0.42, 0.92, u) * smoothstep(0.32, 0.88, v);
    float skyLuma = max(dayCol.r, max(dayCol.g, dayCol.b));
    skyPlanet *= smoothstep(0.45, 0.98, skyLuma);
    dayCol = mix(dayCol, dayCol * vec3(0.32, 0.3, 0.38), skyPlanet);
    nightCol = mix(nightCol, nightCol * 0.48, skyPlanet * 0.82);
  }
  vec3 col = mix(dayCol, nightCol, uNight);
  vec3 horizonMagenta = vec3(0.753, 0.282, 0.565);
  vec3 horizonViolet = vec3(0.427, 0.176, 0.867);
  float horizon = smoothstep(0.08, 0.62, 1.0 - abs(dir.y));
  vec3 duskGrad = mix(horizonMagenta, horizonViolet, smoothstep(-0.15, 0.45, dir.y));
  col = mix(col, duskGrad * 1.12, uDusk * horizon * 0.78);
  col = mix(col, mix(dayCol, nightCol, 0.35), uDusk * 0.42);
  float h = dir.y * 0.5 + 0.5;
  col = mix(col, zenith, smoothstep(0.0, 0.22, 1.0 - h) * 0.2);

  float stripPlanet = smoothstep(0.44, 0.9, u) * smoothstep(0.28, 0.86, v);
  col = mix(col, zenith * 0.55, stripPlanet * 0.92);

  vec3 moonDir = normalize(vec3(0.42, 0.72, 0.58));
  float moonAng = acos(clamp(dot(dir, moonDir), -1.0, 1.0));
  float moonDisc = smoothstep(0.016, 0.011, moonAng);
  float moonHalo = smoothstep(0.048, 0.022, moonAng) * (1.0 - moonDisc) * 0.18;
  vec3 sunLite = normalize(vec3(0.35, 0.55, 0.76));
  float term = dot(dir, sunLite) * 0.5 + 0.5;
  vec3 moonBase = vec3(0.72, 0.68, 0.82);
  vec3 moonShade = vec3(0.42, 0.4, 0.55);
  vec3 moonCol = mix(moonShade, moonBase, term);
  vec3 moonGlow = vec3(0.58, 0.5, 0.75) * moonHalo;
  col = mix(col, moonCol, moonDisc * mix(0.38, 0.3, uNight));
  col += moonGlow * mix(0.14, 0.09, uNight);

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
  const skyMat = useMemo(() => {
    return new ShaderMaterial({
      uniforms: {
        uDayStrip: new Uniform(textures?.v3?.skyDayStrip ?? null),
        uNightStrip: new Uniform(textures?.v3?.skyNightStrip ?? null),
        uNight: new Uniform(0),
        uDusk: new Uniform(0),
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
    const night = skyNightBlend(cyclePhase);
    const dusk = duskHorizonStrength(cyclePhase);
    skyMat.uniforms.uNight.value = night;
    skyMat.uniforms.uDusk.value = dusk;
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
      const starI = starfieldIntensity(cyclePhase);
      mat.opacity = 0.08 + starI * 0.42 * (1 - dusk * 0.55);
      mat.size = 1.6 + starI * 1.4 + Math.sin(state.clock.elapsedTime * 2) * 0.06 * starI;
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