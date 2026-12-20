import { useMemo } from "react";
import { AdditiveBlending, BackSide, Color, ShaderMaterial } from "three";

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform float uFresnelPower;
  uniform float uIntensity;
  uniform float uOpacity;
  void main() {
    float ndv = max(dot(normalize(vNormal), normalize(vView)), 0.0);
    float rim = pow(1.0 - ndv, uFresnelPower);
    float softOuter = smoothstep(1.0, 0.0, rim);
    vec3 color = mix(uPrimary, uSecondary, softOuter);
    float alpha = rim * uIntensity * uOpacity * smoothstep(0.0, 0.35, rim);
    gl_FragColor = vec4(color, alpha);
  }
`;

type AtmosphereHaloProps = {
  haloScale: number;
  rimColorPrimary: string;
  rimColorSecondary: string;
  opacity: number;
  fresnelPower: number;
  intensity: number;
};

export function AtmosphereHalo({
  haloScale,
  rimColorPrimary,
  rimColorSecondary,
  opacity,
  fresnelPower,
  intensity,
}: AtmosphereHaloProps) {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uPrimary: { value: new Color(rimColorPrimary) },
          uSecondary: { value: new Color(rimColorSecondary) },
          uFresnelPower: { value: fresnelPower },
          uIntensity: { value: intensity },
          uOpacity: { value: opacity },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: BackSide,
      }),
    [rimColorPrimary, rimColorSecondary, opacity, fresnelPower, intensity],
  );

  const scaledHalo = haloScale * 1.012;

  return (
    <mesh scale={scaledHalo}>
      <sphereGeometry args={[1, 128, 64]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}