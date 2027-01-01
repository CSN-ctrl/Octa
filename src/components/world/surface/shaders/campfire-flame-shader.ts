import { AdditiveBlending, Color, ShaderMaterial, Uniform } from "three";

const vertexShader = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying float vHeight;

void main() {
  vUv = uv;
  vHeight = position.y;
  vec3 pos = position;
  float flicker = sin(uTime * 6.0 + pos.x * 12.0) * 0.04;
  pos.x *= 1.0 + flicker;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform vec3 uCore;
uniform vec3 uMid;
uniform vec3 uOuter;
uniform float uIntensity;
varying vec2 vUv;
varying float vHeight;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

void main() {
  vec2 uv = vUv;
  float rise = uv.y + uTime * 0.85;
  float n = noise(vec2(uv.x * 3.5 - uTime * 0.55, rise * 4.0));
  float cx = 0.5 + sin(uv.y * 5.5 - uTime * 4.5) * 0.12 * uv.y;
  float halfW = mix(0.42, 0.03, pow(uv.y, 0.85));
  float dx = abs(uv.x - cx) / max(halfW, 0.01);
  float shape = smoothstep(1.0, 0.15, dx);
  shape *= smoothstep(0.0, 0.10, uv.y);
  shape *= smoothstep(1.0, 0.22, uv.y);
  float tongue = smoothstep(0.15, 0.92, uv.y + n * 0.22);
  float core = smoothstep(0.35, 0.0, distance(uv, vec2(0.5, 0.22)));
  vec3 col = mix(uOuter, uMid, tongue);
  col = mix(col, uCore, core * 1.2);
  float alpha = shape * tongue * (0.55 + n * 0.35) * uIntensity;
  gl_FragColor = vec4(col, alpha);
}
`;

export function createCampfireFlameMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: new Uniform(0),
      uCore: new Uniform(new Color("#ffffff")),
      uMid: new Uniform(new Color("#ff3b2f")),
      uOuter: new Uniform(new Color("#7a0b12")),
      uIntensity: new Uniform(1),
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: 2,
  });
}