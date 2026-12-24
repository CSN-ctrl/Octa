import { Stars } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Uniform } from "three";
import { nebulaFragment, nebulaVertex } from "@/components/world/galaxy/shaders/galaxy-planet-shaders";

export function GalaxyCinematicBackdrop() {
  const nebulaRef = useRef<Mesh>(null);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: new Uniform(0) },
        vertexShader: nebulaVertex,
        fragmentShader: nebulaFragment,
        transparent: true,
        depthWrite: false,
        side: BackSide,
      }),
    [],
  );
  const geo = useMemo(() => new SphereGeometry(42, 32, 16), []);

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (nebulaRef.current) {
      nebulaRef.current.rotation.y = state.clock.elapsedTime * 0.012;
    }
  });

  return (
    <>
      <Stars
        radius={85}
        depth={60}
        count={8000}
        factor={4}
        saturation={0.35}
        fade
        speed={0.5}
      />
      <mesh ref={nebulaRef} geometry={geo} material={mat} />
    </>
  );
}