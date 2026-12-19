import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BackSide, Color, Mesh, ShaderMaterial, Vector3 } from "three";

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
  void main() {
    float fresnel = pow(1.0 - max(dot(vNormal, vView), 0.0), uFresnelPower);
    vec3 rim = mix(uPrimary, uSecondary, fresnel);
    float alpha = fresnel * uIntensity;
    gl_FragColor = vec4(rim, alpha);
  }
`;

type AtmosphereHaloProps = {
  haloScale: number;
  rimColorPrimary: string;
  rimColorSecondary: string;
  fresnelPower: number;
  intensity: number;
};

export function AtmosphereHalo({
  haloScale,
  rimColorPrimary,
  rimColorSecondary,
  fresnelPower,
  intensity,
}: AtmosphereHaloProps) {
  const meshRef = useRef<Mesh>(null);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uPrimary: { value: new Color(rimColorPrimary) },
          uSecondary: { value: new Color(rimColorSecondary) },
          uFresnelPower: { value: fresnelPower },
          uIntensity: { value: intensity },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: BackSide,
      }),
    [rimColorPrimary, rimColorSecondary, fresnelPower, intensity],
  );

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(haloScale);
    }
  });

  return (
    <mesh ref={meshRef} scale={haloScale}>
      <sphereGeometry args={[1, 96, 48]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}