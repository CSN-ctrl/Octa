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
  vec3 plumSoil = vec3(0.11, 0.06, 0.16);
  vec3 violetForest = mix(vec3(0.18, 0.1, 0.32), vec3(0.32, 0.14, 0.42), n);
  float mountain = smoothstep(0.48, 0.82, n + vNormal.y * 0.35);
  vec3 silverRange = vec3(0.58, 0.56, 0.66);
  vec3 col = mix(plumSoil, violetForest, smoothstep(0.15, 0.65, n));
  col = mix(col, silverRange, mountain * 0.62);
  col = mix(col, vec3(0.16, 0.12, 0.28), cloud * 0.38);
  float fresnel = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.6);
  col += vec3(0.72, 0.42, 0.82) * fresnel * 0.55;
  col += vec3(0.45, 0.22, 0.68) * fresnel * 0.28;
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
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash(i);
  float n100 = hash(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}
float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.48;
  }
  return v;
}
void main() {
  vec3 p = normalize(vPos);
  float band = smoothstep(-0.15, 0.42, p.y) * smoothstep(0.85, 0.25, abs(p.x));
  float swirl = fbm(p * 2.4 + vec3(uTime * 0.04, uTime * 0.02, 0.0));
  float dust = fbm(p * 5.5 + vec3(0.0, uTime * 0.06, uTime * 0.03));
  vec3 cDeep = vec3(0.106, 0.102, 0.255);
  vec3 cViolet = vec3(0.427, 0.176, 0.867);
  vec3 cMagenta = vec3(0.753, 0.282, 0.565);
  vec3 cBlue = vec3(0.094, 0.282, 0.659);
  vec3 col = mix(cDeep, cViolet, swirl);
  col = mix(col, cMagenta, band * (0.55 + swirl * 0.35));
  col = mix(col, cBlue, dust * 0.38 * (1.0 - band * 0.5));
  col += cMagenta * band * swirl * 0.25;
  float rim = pow(1.0 - abs(p.y), 3.0);
  col += cViolet * rim * 0.12;
  float alpha = (0.14 + swirl * 0.22 + band * 0.18) * smoothstep(42.0, 14.0, length(vPos));
  gl_FragColor = vec4(col, alpha);
}
`;