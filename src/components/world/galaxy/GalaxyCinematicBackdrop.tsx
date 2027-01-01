import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Uniform,
} from "three";
import { nebulaFragment, nebulaVertex } from "@/components/world/galaxy/shaders/galaxy-planet-shaders";
import {
  galaxyStarFragment,
  galaxyStarVertex,
} from "@/components/world/galaxy/shaders/galaxy-starfield-shaders";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const TINTS = [
  [0.91, 0.89, 0.93],
  [0.82, 0.64, 0.92],
  [0.54, 0.27, 0.85],
  [0.44, 0.66, 1.0],
];

function buildStarLayer(count: number, radius: number, seed: number, bright: boolean) {
  const rnd = seeded(seed);
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const tints = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(2 * rnd() - 1);
    const r = radius * (0.72 + rnd() * 0.35);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.35;
    positions[i * 3 + 2] = r * Math.cos(phi);
    sizes[i] = bright ? 1.6 + rnd() * 2.8 : 0.45 + rnd() * 0.85;
    const tint = TINTS[Math.floor(rnd() * TINTS.length)]!;
    const br = bright ? 1.0 : 0.55 + rnd() * 0.35;
    tints[i * 3] = tint[0]! * br;
    tints[i * 3 + 1] = tint[1]! * br;
    tints[i * 3 + 2] = tint[2]! * br;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("aSize", new BufferAttribute(sizes, 1));
  geo.setAttribute("aTint", new BufferAttribute(tints, 3));
  return geo;
}

function GalaxyStarfield() {
  const bgRef = useRef<Points>(null);
  const fgRef = useRef<Points>(null);
  const bgGeo = useMemo(() => buildStarLayer(2200, 78, 3, false), []);
  const fgGeo = useMemo(() => buildStarLayer(400, 62, 9, true), []);

  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: new Uniform(0) },
        vertexShader: galaxyStarVertex,
        fragmentShader: galaxyStarFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (bgRef.current) {
      bgRef.current.rotation.y = state.clock.elapsedTime * 0.004;
    }
    if (fgRef.current) {
      fgRef.current.rotation.y = state.clock.elapsedTime * 0.009;
    }
  });

  return (
    <>
      <points ref={bgRef} geometry={bgGeo} material={mat} frustumCulled={false} />
      <points ref={fgRef} geometry={fgGeo} material={mat} frustumCulled={false} />
    </>
  );
}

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
  const geo = useMemo(() => new SphereGeometry(42, 48, 24), []);

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (nebulaRef.current) {
      nebulaRef.current.rotation.y = state.clock.elapsedTime * 0.012;
    }
  });

  return (
    <>
      <GalaxyStarfield />
      <mesh ref={nebulaRef} geometry={geo} material={mat} />
    </>
  );
}