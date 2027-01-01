export const galaxyStarVertex = /* glsl */ `
attribute float aSize;
attribute vec3 aTint;
varying vec3 vTint;
varying float vTwinkle;

void main() {
  vTint = aTint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vTwinkle = position.x * 0.17 + position.z * 0.23;
  gl_PointSize = aSize * (280.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const galaxyStarFragment = /* glsl */ `
uniform float uTime;
varying vec3 vTint;
varying float vTwinkle;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = length(c);
  float soft = smoothstep(0.5, 0.0, d);
  float tw = 0.85 + 0.15 * sin(uTime * 2.2 + vTwinkle * 12.0);
  vec3 col = vTint * tw;
  float alpha = soft * smoothstep(0.48, 0.15, d);
  gl_FragColor = vec4(col, alpha);
}
`;