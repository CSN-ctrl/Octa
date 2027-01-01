import type { MeshStandardMaterial } from "three";
import type { Texture } from "three";
import { saraktShaderFallbackTexture } from "@/lib/world/sarakt-shader-fallback-texture";

const CACHE_KEY = "sarakt-painted-bark-v4";

const VERT_DECL = /* glsl */ `varying vec2 vSaraktBarkUv;`;
const VERT_ASSIGN = /* glsl */ `
#include <uv_vertex>
vSaraktBarkUv = uv;
`;

const BARK_FRAGMENT = /* glsl */ `
vec4 saraktBarkTex = texture2D(uPaintedAlbedo, vSaraktBarkUv);
float barkLuma = dot(saraktBarkTex.rgb, vec3(0.299, 0.587, 0.114));
vec3 barkRgb = mix(vec3(barkLuma), saraktBarkTex.rgb, 1.28);
barkRgb = clamp(mix(barkRgb, barkRgb * barkRgb * (3.0 - 2.0 * barkRgb), 0.55), 0.0, 1.0);
diffuseColor.rgb *= barkRgb;
float barkH = clamp(vSaraktBarkUv.y, 0.0, 1.0);
float rootAo = mix(0.78, 1.0, smoothstep(0.0, 0.68, barkH));
diffuseColor.rgb *= rootAo;
diffuseColor.rgb *= vec3(0.96, 0.95, 0.98);
`;

export function applyPaintedBarkShader(material: MeshStandardMaterial): void {
  const prevKey =
    typeof material.customProgramCacheKey === "function"
      ? material.customProgramCacheKey.bind(material)
      : null;
  material.customProgramCacheKey = () => {
    const mapId = material.map?.uuid ?? "nomap";
    return `${CACHE_KEY}-${mapId}-${prevKey ? prevKey() : ""}`;
  };
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.(shader, renderer);
    const albedo = material.map ?? saraktShaderFallbackTexture();
    shader.uniforms.uPaintedAlbedo = { value: albedo };
    if (!shader.vertexShader.includes("vSaraktBarkUv")) {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERT_DECL}`);
      shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", VERT_ASSIGN);
    }
    if (!shader.fragmentShader.includes("vSaraktBarkUv")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>\n${VERT_DECL}\nuniform sampler2D uPaintedAlbedo;`,
      );
    }
    if (!shader.fragmentShader.includes("saraktBarkTex")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", BARK_FRAGMENT);
    }
    material.userData.shader = shader;
  };
}