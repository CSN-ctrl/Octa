import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, MeshStandardMaterial } from "three";
import { canopyNightShaderBlend } from "@/lib/world/sarakt-painted-canopy-shaders";
import { duskHorizonStrength, nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";

export const CANOPY_BLOB_SHADER_CACHE = "sarakt-canopy-blob-v8";

/** Lit #e62c1a, underside #7a0f0a–#4a0808, rim slightly brighter — no orange/coral. */
const CRIMSON_LIT = "vec3(0.902, 0.11, 0.09)";
const CRIMSON_MID = "vec3(0.478, 0.05, 0.038)";
const CRIMSON_DEEP = "vec3(0.290, 0.028, 0.028)";
const CRIMSON_RIM = "vec3(0.93, 0.14, 0.1)";

const VERT_DECL = /* glsl */ `varying float vSaraktBlobUp;`;
const VERT_ASSIGN = /* glsl */ `
#include <beginnormal_vertex>
vSaraktBlobUp = objectNormal.y * 0.5 + 0.5;
`;

const BLOB_COLOR_INJECT = /* glsl */ `
#include <color_fragment>
float saraktUp = vSaraktBlobUp;
vec3 saraktDayTop = vec3(0.769, 0.671, 0.941);
vec3 saraktDayBot = vec3(0.282, 0.118, 0.451);
vec3 saraktCrTop = ${CRIMSON_LIT};
vec3 saraktCrBot = mix(${CRIMSON_DEEP}, ${CRIMSON_MID}, saraktUp);
vec3 saraktNightTopB = vec3(0.902, 0.082, 0.095);
vec3 saraktNightBotB = vec3(0.29, 0.026, 0.03);
vec3 saraktNightBody = mix(saraktNightBotB, saraktNightTopB, saraktUp);
vec3 saraktBase = mix(mix(saraktDayBot, saraktDayTop, saraktUp), saraktNightBody, uNightBlob);
vec3 saraktDuskViolet = vec3(0.541, 0.275, 0.847);
diffuseColor.rgb = saraktBase;
diffuseColor.rgb = mix(diffuseColor.rgb, saraktDuskViolet, uDuskBlob * (0.62 + saraktUp * 0.28));
diffuseColor.rgb *= 0.52 + saraktUp * 0.38;
diffuseColor.rgb += saraktDuskViolet * uDuskBlob * (0.52 + saraktUp * 0.36);
`;

const BLOB_WRAP_LIGHT = /* glsl */ `
float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
dotNL = dotNL * 0.5 + 0.5;
`;

const BLOB_NIGHT_OPAQUE = /* glsl */ `
#include <opaque_fragment>
float saraktUpO = vSaraktBlobUp;
vec3 saraktNightTop = vec3(0.902, 0.082, 0.095);
vec3 saraktNightBot = vec3(0.29, 0.026, 0.03);
vec3 saraktNightFill = mix(saraktNightBot, saraktNightTop, saraktUpO);
gl_FragColor.rgb = mix(gl_FragColor.rgb, saraktNightFill, uNightBlob * 0.88); // saraktNightOpaqueMix
`;

const BLOB_RIM_EMISSIVE = /* glsl */ `
#include <emissive_fragment>
float saraktUpE = vSaraktBlobUp;
vec3 saraktNightFill = mix(vec3(0.29, 0.026, 0.03), vec3(0.902, 0.082, 0.095), saraktUpE);
vec3 saraktDuskGlow = vec3(0.541, 0.275, 0.847);
totalEmissiveRadiance += saraktDuskGlow * uDuskBlob * (1.02 + saraktUpE * 0.48);
vec3 saraktCrGlow = mix(saraktNightFill, ${CRIMSON_RIM}, 0.35);
float saraktNdV = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
float saraktRim = smoothstep(0.02, 0.55, 1.0 - saraktNdV);
totalEmissiveRadiance += saraktCrGlow * saraktRim * uNightBlob * uBlobRim * 0.72;
`;

function applyCanopyBlobShaders(material: MeshStandardMaterial): void {
  material.customProgramCacheKey = () => CANOPY_BLOB_SHADER_CACHE;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    shader.uniforms.uNightBlob = { value: 0 };
    shader.uniforms.uDuskBlob = { value: 0 };
    shader.uniforms.uBlobRim = { value: 1 };
    if (!shader.vertexShader.includes("vSaraktBlobUp")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        VERT_ASSIGN,
      );
    }
    if (!shader.fragmentShader.includes("vSaraktBlobUp")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>\nvarying float vSaraktBlobUp;\nuniform float uNightBlob;\nuniform float uDuskBlob;\nuniform float uBlobRim;`,
      );
    }
    if (!shader.fragmentShader.includes("saraktDayTop")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        BLOB_COLOR_INJECT,
      );
    }
    if (!shader.fragmentShader.includes("dotNL * 0.5 + 0.5")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "float dotNL = saturate( dot( geometryNormal, directLight.direction ) );",
        BLOB_WRAP_LIGHT.trim(),
      );
    }
    if (!shader.fragmentShader.includes("saraktCrGlow")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissive_fragment>",
        BLOB_RIM_EMISSIVE,
      );
    }
    if (!shader.fragmentShader.includes("saraktNightOpaqueMix")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        BLOB_NIGHT_OPAQUE,
      );
    }
    material.userData.shader = shader;
    material.userData.nightBlobUniform = shader.uniforms.uNightBlob;
    material.userData.duskBlobUniform = shader.uniforms.uDuskBlob;
    material.userData.blobRimUniform = shader.uniforms.uBlobRim;
  };
}

export function createCanopyBlobMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: new Color("#ffffff"),
    roughness: 0.94,
    metalness: 0,
    flatShading: false,
    fog: true,
  });
  applyCanopyBlobShaders(mat);
  return mat;
}

export function useCanopyBlobMaterial(
  cyclePhase: number,
  nightEmissiveScale = 1,
): MeshStandardMaterial {
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const mat = useMemo(() => {
    const m = createCanopyBlobMaterial();
    matRef.current = m;
    return m;
  }, []);

  useFrame(() => {
    const m = matRef.current;
    if (!m) return;
    const phase = readSurfaceFrameCyclePhase();
    const nightForShader = canopyNightShaderBlend(phase);
    const n = nightBlend(phase);
    const dusk = duskHorizonStrength(phase);
    const scale = Math.max(0.35, Math.min(1.25, nightEmissiveScale));
    const shader = m.userData.shader as
      | {
          uniforms: {
            uNightBlob?: { value: number };
            uDuskBlob?: { value: number };
            uBlobRim?: { value: number };
          };
        }
      | undefined;
    const nightU = (m.userData.nightBlobUniform as { value: number } | undefined) ?? shader?.uniforms?.uNightBlob;
    if (nightU) nightU.value = Math.max(nightForShader, n * 0.82);
    const duskU = (m.userData.duskBlobUniform as { value: number } | undefined) ?? shader?.uniforms?.uDuskBlob;
    if (duskU) duskU.value = dusk;
    const rimU = (m.userData.blobRimUniform as { value: number } | undefined) ?? shader?.uniforms?.uBlobRim;
    if (rimU) rimU.value = (0.35 + n * 0.55) * scale;
    if (dusk > 0.12) {
      m.emissive.set("#8a48e0");
      m.emissiveIntensity = dusk * 3.1;
    } else if (n > 0.2) {
      m.emissive.set("#7a0f0a");
      m.emissiveIntensity = nightForShader * 0.07 * scale;
    } else {
      m.emissive.set("#000000");
      m.emissiveIntensity = 0;
    }
  });

  return mat;
}