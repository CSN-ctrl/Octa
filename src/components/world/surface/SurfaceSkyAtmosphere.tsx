import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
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
  nightBlend,
  skyNightBlend,
  starfieldIntensity,
} from "@/lib/planet-hud/day-night-cycle";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { SKY_STRIP_U_OFFSET } from "@/lib/world/surface-sky-strip";
import { createSurfaceSoftSpriteTexture } from "@/lib/world/surface-soft-sprite-texture";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";

type SurfaceSkyAtmosphereProps = {
  cyclePhase: number;
  horizonStripMix?: number;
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
uniform float uNightFull;
uniform float uDusk;
uniform float uHasTex;
uniform float uStripOffset;
uniform float uShowMoon;
uniform float uCloudDrift;
uniform float uHorizonStripMix;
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

  float nightGate = max(uNight, uNightFull);
  if (nightGate > 0.4) {
    float nightEl = clamp(dir.y, 0.0, 1.0);
    vec3 nightZen = vec3(0.035, 0.031, 0.067);
    vec3 nightHor = vec3(0.14, 0.12, 0.24);
    vec3 col = mix(nightHor, nightZen, smoothstep(0.04, 0.9, nightEl));
    float skyLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    if (skyLuma > 0.2) {
      col *= 0.2 / max(skyLuma, 0.0001);
    }
    float auroraBand = smoothstep(0.08, 0.22, dir.y) * smoothstep(0.58, 0.32, dir.y);
    float auroraWave =
      sin(dir.x * 7.5 + uCloudDrift * 0.48) * 0.5 + 0.5;
    auroraWave *= 0.42 + 0.58 * sin(dir.z * 5.0 - uCloudDrift * 0.62 + 1.1);
    auroraWave *= 0.55 + 0.45 * sin(dir.x * 10.5 - dir.z * 2.8 + uCloudDrift * 0.3);
    vec3 aurora = mix(vec3(0.4, 0.11, 0.5), vec3(0.58, 0.17, 0.64), auroraWave);
    float curtain = auroraBand * (0.68 + auroraWave * 0.55);
    col += aurora * curtain;
    float finalLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float cap = mix(0.4, 0.24, smoothstep(0.48, 0.1, dir.y));
    if (finalLuma > cap) {
      col *= cap / max(finalLuma, 0.0001);
    }
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  float u = atan(dir.z, dir.x) / 6.28318530718 + 0.5;
  float v = clamp(dir.y * 0.52 + 0.46, 0.04, 0.96);
  vec3 zenith = mix(vec3(0.541, 0.373, 0.816), vec3(0.04, 0.03, 0.07), uNight);
  vec3 dayCol = zenith;
  vec3 nightCol = zenith;
  if (uHasTex > 0.5) {
    vec3 stripDay = sampleSkyStrip(uDayStrip, u, v);
    vec3 stripNight = sampleSkyStrip(uNightStrip, u, v);
    float stripLuma = max(stripDay.r, max(stripDay.g, stripDay.b));
    float highSkyElev = smoothstep(0.44, 0.72, dir.y);
    float horizonBand = smoothstep(0.48, 0.1, dir.y);
    float brightStripBlob = smoothstep(0.32, 0.72, stripLuma);
    float stripBlobDamp = brightStripBlob * (1.0 - highSkyElev * 0.94);
    stripBlobDamp = max(stripBlobDamp, brightStripBlob * horizonBand * 0.9);
    float stripPale = smoothstep(0.52, 0.88, stripLuma);
    float stripMix = uHorizonStripMix * horizonBand * (1.0 - stripBlobDamp) * (1.0 - stripPale * 0.62);
    dayCol = mix(zenith, stripDay, stripMix * 0.48);
    nightCol = mix(zenith * 0.65, stripNight, stripMix * 0.14 * (1.0 - uNight * 0.65));
  }
  vec3 col = mix(dayCol, nightCol, uNight);
  float paintedDay = 1.0 - uNight;
  vec3 dayZenLo = vec3(0.34, 0.2, 0.72);
  vec3 dayZenHi = vec3(0.44, 0.26, 0.84);
  vec3 dayHorLo = vec3(0.64, 0.48, 0.86);
  vec3 dayHorHi = vec3(0.68, 0.52, 0.88);
  float skyElev = clamp(dir.y * 0.9 + 0.08, 0.0, 1.0);
  vec3 paintedDaySky = mix(dayHorLo, dayHorHi, smoothstep(0.05, 0.38, skyElev));
  paintedDaySky = mix(paintedDaySky, mix(dayZenLo, dayZenHi, skyElev), smoothstep(0.28, 0.92, skyElev));
  float zenithBoost = smoothstep(0.42, 0.98, skyElev);
  paintedDaySky = mix(paintedDaySky, dayZenHi, zenithBoost * 1.02);
  paintedDaySky = mix(paintedDaySky, dayZenLo, zenithBoost * smoothstep(0.55, 0.98, skyElev) * 0.35);
  col = mix(col, paintedDaySky, paintedDay * (1.22 - uDusk * 0.24));
  if (uNight < 0.08) {
    float zen = clamp(dir.y * 0.88 + 0.1, 0.0, 1.0);
    vec3 zenithPop = vec3(0.48, 0.3, 0.78);
    col = mix(col, zenithPop, smoothstep(0.55, 0.98, zen) * 0.48);
  }
  vec3 horizonMagenta = vec3(0.753, 0.282, 0.565);
  vec3 horizonViolet = vec3(0.427, 0.176, 0.867);
  float horizon = smoothstep(0.08, 0.62, 1.0 - abs(dir.y));
  vec3 duskGrad = mix(horizonMagenta, horizonViolet, smoothstep(-0.15, 0.45, dir.y));
  col = mix(col, duskGrad * 1.12, uDusk * horizon * 0.78);
  col = mix(col, mix(dayCol, nightCol, 0.35), uDusk * 0.42);
  float h = dir.y * 0.5 + 0.5;
  col = mix(col, zenith, smoothstep(0.0, 0.22, 1.0 - h) * 0.04 * uNight);
  float cloudLayer = smoothstep(0.22, 0.78, dir.y);
  vec3 cloudPaint = vec3(0.0);
  if (uHasTex > 0.5) {
    cloudPaint = sampleSkyStrip(uDayStrip, u, v + 0.08);
  }
  float cloudNoise = sin(dir.x * 9.0 + uCloudDrift) * sin(dir.z * 7.0 - uCloudDrift * 0.62);
  cloudNoise += sin(dir.x * 14.0 - uCloudDrift * 0.4 + dir.z * 5.0) * 0.45;
  float cloudMask = smoothstep(0.08, 0.52, cloudNoise) * cloudLayer;
  float cloudNoise2 =
    sin(dir.x * 5.4 + uCloudDrift * 0.62 + 1.8) * sin(dir.z * 4.2 - uCloudDrift * 0.38 + 0.6);
  float cloudMask2 = smoothstep(0.18, 0.55, cloudNoise2) * cloudLayer;
  vec3 softCloud = mix(vec3(0.72, 0.62, 0.88), cloudPaint, 0.55);
  float dayCloudMix = max(cloudMask, cloudMask2 * 0.72);
  col = mix(col, softCloud, dayCloudMix * (1.0 - uNight) * 0.5);
  col = mix(col, col * 0.94, dayCloudMix * uNight * 0.08);

  if (uNight > 0.35) {
    float nightEl = clamp(dir.y, 0.0, 1.0);
    vec3 nightZen = vec3(0.035, 0.031, 0.067);
    vec3 nightHor = vec3(0.13, 0.11, 0.22);
    vec3 nightBase = mix(nightHor, nightZen, smoothstep(0.06, 0.9, nightEl));
    col = mix(col, nightBase, smoothstep(0.35, 0.92, uNight));
  }

  float auroraBand = smoothstep(0.08, 0.22, dir.y) * smoothstep(0.58, 0.32, dir.y);
  float auroraWave =
    sin(dir.x * 7.5 + uCloudDrift * 0.48) * 0.5 + 0.5;
  auroraWave *= 0.42 + 0.58 * sin(dir.z * 5.0 - uCloudDrift * 0.62 + 1.1);
  auroraWave *= 0.55 + 0.45 * sin(dir.x * 10.5 - dir.z * 2.8 + uCloudDrift * 0.3);
  vec3 aurora = mix(vec3(0.4, 0.11, 0.5), vec3(0.58, 0.17, 0.64), auroraWave);
  float auroraAmt = auroraBand * (0.55 + auroraWave * 0.45) * uNight;
  col += aurora * auroraAmt;

  float skyLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float skyLumaCap = mix(0.92, 0.36, smoothstep(0.4, 0.95, uNight));
  if (skyLuma > skyLumaCap) {
    col *= skyLumaCap / max(skyLuma, 0.0001);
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

export function SurfaceSkyAtmosphere({
  cyclePhase,
  horizonStripMix = 1,
}: SurfaceSkyAtmosphereProps) {
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  const skyDuskForStars = duskHorizonStrength(cyclePhase);
  const starOpacity =
    0.12 + starfieldIntensity(cyclePhase) * 0.55 * (1 - skyDuskForStars * 0.45);
  const reducedMotion = usePrefersReducedMotion();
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
        uNightFull: new Uniform(0),
        uDusk: new Uniform(0),
        uHasTex: new Uniform(textures?.v3?.skyDayStrip ? 1 : 0),
        uStripOffset: new Uniform(SKY_STRIP_U_OFFSET),
        uShowMoon: new Uniform(1),
        uCloudDrift: new Uniform(0),
        uHorizonStripMix: new Uniform(1),
      },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      side: BackSide,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      fog: false,
    });
  }, [textures]);

  const skyMatRef = useRef(skyMat);
  skyMatRef.current = skyMat;
  const texturesRef = useRef(textures);
  texturesRef.current = textures;

  const domeGeo = useMemo(() => new SphereGeometry(120, 64, 40), []);
  const starGeo = useMemo(() => buildTwinkleStars(5200), []);
  const starSprite = useMemo(() => createSurfaceSoftSpriteTexture(), []);

  useLayoutEffect(() => {
    const mat = skyMatRef.current;
    const night = skyNightBlend(cyclePhase);
    const nightFull = nightBlend(cyclePhase);
    const dusk = duskHorizonStrength(cyclePhase);
    mat.uniforms.uNight.value = night;
    mat.uniforms.uNightFull.value = nightFull;
    mat.uniforms.uDusk.value = dusk;
    if (domeRef.current) domeRef.current.material = mat;
  }, [cyclePhase]);

  useFrame((state) => {
    const mat = skyMatRef.current;
    const phase = cyclePhaseRef.current;
    const night = skyNightBlend(phase);
    const nightFull = nightBlend(phase);
    const dusk = duskHorizonStrength(phase);
    mat.uniforms.uNight.value = night;
    mat.uniforms.uNightFull.value = nightFull;
    mat.uniforms.uDusk.value = dusk;
    mat.uniforms.uCloudDrift.value = reducedMotion ? 0 : state.clock.elapsedTime * 0.11;
    mat.uniforms.uHorizonStripMix.value = horizonStripMix;
    const tex = texturesRef.current;
    if (tex?.v3?.skyDayStrip) {
      mat.uniforms.uDayStrip.value = tex.v3.skyDayStrip;
      mat.uniforms.uNightStrip.value = tex.v3.skyNightStrip;
      mat.uniforms.uHasTex.value = 1;
    }
    if (domeRef.current) {
      domeRef.current.position.copy(camera.position);
    }
    if (starsRef.current) {
      starsRef.current.position.copy(camera.position);
      const mat = starsRef.current.material as PointsMaterial;
      const starI = starfieldIntensity(phase);
      const duskStrength = duskHorizonStrength(phase);
      mat.opacity = 0.12 + starI * 0.55 * (1 - duskStrength * 0.45);
      mat.size =
        1.6 +
        starI * 1.4 +
        (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2) * 0.06 * starI);
    }
  });

  return (
    <group renderOrder={-1000}>
      <mesh ref={domeRef} geometry={domeGeo} material={skyMat} frustumCulled={false} renderOrder={-1000} />
      <points ref={starsRef} geometry={starGeo} frustumCulled={false} renderOrder={-2}>
        <pointsMaterial
          map={starSprite}
          alphaMap={starSprite}
          vertexColors
          size={2.4}
          sizeAttenuation={false}
          transparent
          opacity={starOpacity}
          alphaTest={0.04}
          depthWrite={false}
          fog={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}