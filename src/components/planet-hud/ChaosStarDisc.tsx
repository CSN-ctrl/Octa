import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, DoubleSide, Mesh, ShaderMaterial, Vector3 } from "three";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uTime;
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p);
    float core = smoothstep(0.22, 0.0, r);
    float glow = smoothstep(0.5, 0.12, r) * 0.65;
    float pulse = 0.92 + 0.08 * sin(uTime * 1.4);
    float alpha = (core + glow) * pulse;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

type ChaosStarDiscProps = {
  direction: [number, number, number];
};

export function ChaosStarDisc({ direction }: ChaosStarDiscProps) {
  const meshRef = useRef<Mesh>(null);
  const mat = useMemo(() => {
    return new ShaderMaterial({
      uniforms: {
        uColor: { value: new Color("#e4d8f8") },
        uTime: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });
  }, []);

  const position = useMemo(() => {
    const dir = new Vector3(...direction).normalize().multiplyScalar(14);
    return [dir.x, dir.y, dir.z] as [number, number, number];
  }, [direction]);

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (meshRef.current) {
      meshRef.current.lookAt(0, 0, 0);
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <circleGeometry args={[2.2, 64]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}