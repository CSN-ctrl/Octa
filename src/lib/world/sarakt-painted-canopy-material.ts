import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  type Texture,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { applyAlbedoMap } from "@/lib/world/sarakt-material-texture";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";
import { applyFoliageWindShader } from "@/lib/planet-hud/vegetation-grass-shader";

const DAY_VIOLET = new Color("#8a5ed8");
const NIGHT_PLUM = new Color("#2a1440");
const MAX_CANOPY_EMISSIVE = 0.35;
const CACHE_KEY = "sarakt-painted-canopy-v5";

const VERT_DECL = /* glsl */ `varying vec2 vPaintedCanopyUv;`;
const VERT_ASSIGN = /* glsl */ `
#include <uv_vertex>
vPaintedCanopyUv = uv;
`;

const CANOPY_MAP_FRAGMENT = /* glsl */ `
vec4 saraktCanopyTex = texture2D(uPaintedAlbedo, vPaintedCanopyUv);
diffuseColor *= saraktCanopyTex;
float saraktCanopyEdge = mix(0.05, 1.0, smoothstep(0.5, 0.1, diffuseColor.a));
float saraktCanopyTip = smoothstep(0.58, 0.94, vPaintedCanopyUv.y);
vec3 saraktPlum = vec3(0.165, 0.078, 0.251);
float litShape = saraktCanopyEdge * saraktCanopyTip;
diffuseColor.rgb = mix(saraktPlum, diffuseColor.rgb, litShape);
diffuseColor.rgb = mix(diffuseColor.rgb, saraktPlum, uNightCanopy * (1.0 - litShape) * 0.98);
`;

const CANOPY_TIP_EMISSIVE = /* glsl */ `
#include <emissive_fragment>
float saraktTipMask = smoothstep(0.62, 0.96, vPaintedCanopyUv.y);
float saraktFringeMask = 1.0 - smoothstep(0.18, 0.62, diffuseColor.a);
vec3 saraktCrimsonGlow = vec3(0.902, 0.173, 0.102);
totalEmissiveRadiance = saraktCrimsonGlow * saraktTipMask * max(saraktFringeMask, 0.22 * saraktTipMask) * uTipGlow;
`;

function applyCanopyPaintedShaders(material: MeshStandardMaterial): void {
  const prevKey =
    typeof material.customProgramCacheKey === "function"
      ? material.customProgramCacheKey.bind(material)
      : null;
  material.customProgramCacheKey = () => {
    const mapId = material.map?.uuid ?? "nomap";
    return `${CACHE_KEY}-${mapId}-${prevKey ? prevKey() : ""}`;
  };
  const prevWind = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prevWind?.(shader, renderer);
    const albedo = material.map ?? saraktShaderFallbackTexture();
    shader.uniforms.uPaintedAlbedo = { value: albedo };
    shader.uniforms.uNightCanopy = { value: 0 };
    shader.uniforms.uTipGlow = { value: 0 };
    if (!shader.vertexShader.includes("vPaintedCanopyUv")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("vPaintedCanopyUv")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>\n${VERT_DECL}\nuniform sampler2D uPaintedAlbedo;\nuniform float uNightCanopy;\nuniform float uTipGlow;`,
      );
    }
    if (!shader.fragmentShader.includes("saraktCanopyTex")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", CANOPY_MAP_FRAGMENT);
    }
    if (!shader.fragmentShader.includes("saraktTipMask")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissive_fragment>",
        CANOPY_TIP_EMISSIVE,
      );
    }
    material.userData.shader = shader;
    material.userData.tipGlowUniform = shader.uniforms.uTipGlow;
    material.userData.nightCanopyUniform = shader.uniforms.uNightCanopy;
  };
}

function createCanopyMaterial(map: Texture | null): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: DAY_VIOLET,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    alphaTest: 0.22,
    side: DoubleSide,
    depthWrite: false,
    fog: true,
    map: map ?? saraktShaderFallbackTexture(),
  });
  applyFoliageWindShader(mat);
  applyCanopyPaintedShaders(mat);
  return mat;
}

export function usePaintedCanopyMaterial(
  map: Texture | null | undefined,
  cyclePhase: number,
  nightEmissiveScale = 1,
): MeshStandardMaterial {
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createCanopyMaterial(map ?? null);
    matRef.current = m;
    return m;
  }, [map]);

  useEffect(() => {
    const m = matRef.current;
    if (!m) return;
    if (map) applyAlbedoMap(m, map);
    const shader = m.userData.shader as { uniforms: { uPaintedAlbedo?: { value: Texture } } } | undefined;
    if (shader?.uniforms?.uPaintedAlbedo) {
      shader.uniforms.uPaintedAlbedo.value = map ?? saraktShaderFallbackTexture();
    }
  }, [map]);

  useFrame((state) => {
    const m = matRef.current;
    if (!m) return;
    const n = nightBlend(cyclePhase);
    const scale = Math.max(0.2, Math.min(1, nightEmissiveScale));

    if (n < 0.08) {
      m.color.copy(DAY_VIOLET);
      m.emissive.set("#000000");
      m.emissiveIntensity = 0;
    } else {
      m.color.copy(DAY_VIOLET).lerp(NIGHT_PLUM, Math.min(1, n * 0.92));
      m.emissive.set("#000000");
      m.emissiveIntensity = 0;
    }

    const shader = m.userData.shader as
      | {
          uniforms: {
            uTime?: { value: number };
            uTipGlow?: { value: number };
            uNightCanopy?: { value: number };
          };
        }
      | undefined;
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
    const tipVal = n * (0.48 + 0.52 * scale);
    const tip = m.userData.tipGlowUniform as { value: number } | undefined;
    if (tip) tip.value = tipVal;
    else if (shader?.uniforms?.uTipGlow) shader.uniforms.uTipGlow.value = tipVal;
    const nightU = m.userData.nightCanopyUniform as { value: number } | undefined;
    if (nightU) nightU.value = n;
    else if (shader?.uniforms?.uNightCanopy) shader.uniforms.uNightCanopy.value = n;
  });

  return mat;
}