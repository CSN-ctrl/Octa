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
  Vector3,
} from "three";
import {
  duskHorizonStrength,
  skyNightBlend,
  starfieldIntensity,
} from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import { SKY_STRIP_U_OFFSET } from "@/lib/world/surface-sky-strip";
import { createSurfaceSoftSpriteTexture } from "@/lib/world/surface-soft-sprite-texture";

type SurfaceSkyAtmosphereProps = {
  cyclePhase: number;
};

const skyVertex = /* glsl */ `
varying vec3 vSkyDir;
void main() {
  vSkyDir = normalize(position);
  vec4 world = modelMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const skyFragment = /* glsl */ `
uniform sampler2D uDayStrip;
uniform sampler2D uNightStrip;
uniform float uNight;
uniform float uDusk;
uniform float uHasTex;
uniform float uStripOffset;
uniform float uShowMoon;
uniform float uCloudDrift;
uniform vec3 uPlanetDir;
varying vec3 vSkyDir;

vec3 sampleSkyStrip(sampler2D tex, float u, float v) {
  float u0 = fract(u + uStripOffset);
  float du = 0.036;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (float k = -2.0; k <= 2.0; k += 1.0) {
    float w = 1.0 - abs(k) * 0.2;
    acc += texture2D(tex, vec2(fract(u0 + k * du), v)).rgb * w;
    wsum += w;
  }
  vec3 cm = acc / wsum;
  float seamEdge = smoothstep(0.1, 0.0, min(u0, 1.0 - u0));
  vec3 seamWide = vec3(0.0);
  float w2 = 0.0;
  for (float j = -3.0; j <= 3.0; j += 1.0) {
    float ww = 1.0 - abs(j) * 0.14;
    seamWide += texture2D(tex, vec2(fract(u0 + j * du * 1.35), v)).rgb * ww;
    w2 += ww;
  }
  seamWide /= w2;
  return mix(cm, seamWide, seamEdge * 0.88);
}

void main() {
  vec3 dir = normalize(vSkyDir);
  if (dir.y < 0.03) discard;
  float u = atan(dir.z, dir.x) / 6.28318530718 + 0.5;
  float v = clamp(dir.y * 0.52 + 0.46, 0.04, 0.96);
  vec3 zenith = mix(vec3(0.09, 0.08, 0.17), vec3(0.03, 0.02, 0.06), uNight);
  vec3 dayCol = zenith;
  vec3 nightCol = zenith;
  if (uHasTex > 0.5) {
    vec3 stripDay = sampleSkyStrip(uDayStrip, u, v);
    vec3 stripNight = sampleSkyStrip(uNightStrip, u, v);
    float stripLuma = max(stripDay.r, max(stripDay.g, stripDay.b));
    float highSkyElev = smoothstep(0.44, 0.72, dir.y);
    float brightStripBlob = smoothstep(0.32, 0.72, stripLuma);
    float stripBlobDamp = brightStripBlob * (1.0 - highSkyElev * 0.94);
    float horizonBand = smoothstep(0.48, 0.1, dir.y);
    dayCol = mix(zenith, stripDay, horizonBand * (1.0 - stripBlobDamp * 0.96));
    nightCol = mix(zenith * 0.65, stripNight, horizonBand * (1.0 - stripBlobDamp * 0.88));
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
  float cloudLayer = smoothstep(0.28, 0.72, dir.y);
  float cloudNoise = sin(dir.x * 9.0 + uCloudDrift) * sin(dir.z * 7.0 - uCloudDrift * 0.62);
  cloudNoise += sin(dir.x * 14.0 - uCloudDrift * 0.4 + dir.z * 5.0) * 0.45;
  float cloudMask = smoothstep(0.15, 0.55, cloudNoise) * cloudLayer * horizon;
  col = mix(col, mix(col, vec3(0.88, 0.84, 0.96), 0.55), cloudMask * (1.0 - uNight) * 0.42);
  col = mix(col, col * 0.92, cloudMask * uNight * 0.18);

  {
    vec3 planetDir = normalize(uPlanetDir);
    float planetAng = acos(clamp(dot(dir, planetDir), -1.0, 1.0));
    float skyHigh = smoothstep(0.36, 0.68, dir.y);
    float planetDisc = smoothstep(0.042, 0.012, planetAng) * skyHigh;
    float planetHalo = smoothstep(0.065, 0.02, planetAng) * (1.0 - planetDisc) * 0.26;
    vec3 planetCol = vec3(0.56, 0.48, 0.66);
    vec3 planetHaloCol = vec3(0.48, 0.4, 0.58);
    col = mix(col, planetCol, planetDisc * mix(0.78, 0.62, uNight));
    col += planetHaloCol * planetHalo * mix(0.16, 0.11, uNight);
    if (uHasTex > 0.5) {
      float vPlanet = clamp(0.66 + dir.y * 0.24, 0.56, 0.88);
      vec3 planetSample = mix(sampleSkyStrip(uDayStrip, u, vPlanet), sampleSkyStrip(uNightStrip, u, vPlanet), uNight);
      float planetLuma = max(planetSample.r, max(planetSample.g, planetSample.b));
      float stripPlanet = smoothstep(0.12, 0.34, planetLuma) * skyHigh * 0.35;
      col = mix(col, planetSample, stripPlanet * mix(0.22, 0.18, uNight));
    }
  }

  if (uShowMoon > 0.5) {
    vec3 moonDir = normalize(vec3(0.48, 0.92, 0.08));
    float moonAng = acos(clamp(dot(dir, moonDir), -1.0, 1.0));
    float moonDisc = smoothstep(0.0062, 0.0042, moonAng);
    float moonHalo = smoothstep(0.016, 0.008, moonAng) * (1.0 - moonDisc) * 0.08;
    vec3 sunLite = normalize(vec3(0.35, 0.55, 0.76));
    float term = dot(dir, sunLite) * 0.5 + 0.5;
    vec3 moonBase = vec3(0.58, 0.54, 0.68);
    vec3 moonShade = vec3(0.34, 0.32, 0.44);
    vec3 moonCol = mix(moonShade, moonBase, term);
    vec3 moonGlow = vec3(0.48, 0.42, 0.62) * moonHalo;
    col = mix(col, moonCol, moonDisc * mix(0.14, 0.11, uNight));
    col += moonGlow * mix(0.035, 0.022, uNight);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

/** Dim planet in upper third, off-centre — aligned to default spawn camera. */
function defaultSkyPlanetDirection(): [number, number, number] {
  const { yaw, pitch } = DEFAULT_GROUNDED_POSE;
  const forward = new Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  ).normalize();
  const worldUp = new Vector3(0, 1, 0);
  const right = new Vector3().crossVectors(forward, worldUp).normalize();
  const up = new Vector3().crossVectors(right, forward).normalize();
  const v = forward
    .clone()
    .multiplyScalar(0.38)
    .add(up.clone().multiplyScalar(0.5))
    .add(right.clone().multiplyScalar(-0.4))
    .normalize();
  return [v.x, v.y, v.z];
}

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
        uStripOffset: new Uniform(SKY_STRIP_U_OFFSET),
        uShowMoon: new Uniform(1),
        uCloudDrift: new Uniform(0),
        uPlanetDir: new Uniform(new Vector3(...defaultSkyPlanetDirection())),
      },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: BackSide,
      depthWrite: false,
    });
  }, [textures]);

  const domeGeo = useMemo(() => new SphereGeometry(120, 64, 40), []);
  const starGeo = useMemo(() => buildTwinkleStars(5200), []);
  const starSprite = useMemo(() => createSurfaceSoftSpriteTexture(), []);

  useFrame((state) => {
    const night = skyNightBlend(cyclePhase);
    const dusk = duskHorizonStrength(cyclePhase);
    skyMat.uniforms.uNight.value = night;
    skyMat.uniforms.uDusk.value = dusk;
    skyMat.uniforms.uCloudDrift.value = state.clock.elapsedTime * 0.11;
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
          map={starSprite}
          alphaMap={starSprite}
          vertexColors
          size={2.4}
          sizeAttenuation={false}
          transparent
          opacity={0.2}
          alphaTest={0.04}
          depthWrite={false}
          fog={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}