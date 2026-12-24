import { ShaderMaterial, Uniform } from "three";

const primeVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vUv;
void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const primeFragment = /* glsl */ `
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vUv;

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
  float n = noise(vUv * 8.0 + vec2(uTime * 0.03, 0.0));
  float cloud = smoothstep(0.35, 0.75, noise(vUv * 12.0 - uTime * 0.02));
  vec3 land = mix(vec3(0.12, 0.05, 0.22), vec3(0.28, 0.08, 0.38), n);
  vec3 cities = vec3(1.0, 0.55, 0.35) * smoothstep(0.62, 0.88, n) * 0.35;
  vec3 col = mix(land, vec3(0.18, 0.14, 0.32), cloud * 0.45);
  col += cities * (0.35 + 0.25 * sin(uTime * 2.0 + n * 10.0));
  float fresnel = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.6);
  col += vec3(0.9, 0.15, 0.45) * fresnel * 0.85;
  col += vec3(0.55, 0.2, 0.95) * fresnel * 0.35;
  gl_FragColor = vec4(col, 1.0);
}
`;

const zytheraFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec2 vUv;

void main() {
  float n = sin(vUv.x * 18.0) * cos(vUv.y * 14.0);
  vec3 base = mix(vec3(0.12, 0.14, 0.22), vec3(0.18, 0.16, 0.28), n * 0.5 + 0.5);
  float fresnel = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
  vec3 rim = vec3(0.55, 0.62, 0.95) * fresnel * 0.65;
  gl_FragColor = vec4(base + rim, 1.0);
}
`;

export function createPrimePlanetMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: new Uniform(0) },
    vertexShader: primeVertex,
    fragmentShader: primeFragment,
  });
}

export function createZytheraPlanetMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {},
    vertexShader: primeVertex,
    fragmentShader: zytheraFragment,
  });
}

export const nebulaVertex = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const nebulaFragment = /* glsl */ `
uniform float uTime;
varying vec3 vPos;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}
void main() {
  float n = hash(vPos * 0.08 + vec3(uTime * 0.02, 0.0, uTime * 0.015));
  float swirl = sin(vPos.x * 0.06 + vPos.z * 0.05 + uTime * 0.12) * 0.5 + 0.5;
  vec3 col = mix(vec3(0.18, 0.06, 0.28), vec3(0.42, 0.12, 0.38), swirl);
  float alpha = (0.08 + n * 0.12) * smoothstep(38.0, 12.0, length(vPos.xz));
  gl_FragColor = vec4(col, alpha);
}
`;