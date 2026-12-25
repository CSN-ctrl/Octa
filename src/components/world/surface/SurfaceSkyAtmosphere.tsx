import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Uniform,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

type SurfaceSkyAtmosphereProps = {
  cyclePhase: number;
};

const skyVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const skyFragment = /* glsl */ `
uniform float uNight;
varying vec3 vWorld;

void main() {
  float h = normalize(vWorld).y * 0.5 + 0.5;
  vec3 zenith = mix(vec3(0.035, 0.031, 0.047), vec3(0.016, 0.012, 0.031), uNight);
  vec3 mid = mix(vec3(0.11, 0.10, 0.26), vec3(0.035, 0.02, 0.06), uNight);
  vec3 horizon = mix(vec3(0.29, 0.14, 0.48), vec3(0.039, 0.024, 0.086), uNight);
  vec3 glow = mix(vec3(0.75, 0.28, 0.56), vec3(0.05, 0.03, 0.08), uNight);
  vec3 col = mix(zenith, mid, smoothstep(0.0, 0.55, h));
  col = mix(col, horizon, smoothstep(0.45, 0.92, h));
  col += glow * smoothstep(0.78, 1.0, h) * (0.25 + (1.0 - uNight) * 0.35);
  gl_FragColor = vec4(col, 1.0);
}
`;

function buildTwinkleStars(count: number): BufferGeometry {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const cA = new Color("#e8e3ee");
  const cB = new Color("#d0a2ea");
  const cC = new Color("#b8d0ff");
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 68 + Math.random() * 4;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi));
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    sizes[i] = 1.2 + Math.random() * 2.6;
    const pick = Math.random();
    const col = pick < 0.45 ? cA : pick < 0.8 ? cB : cC;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  return geo;
}

export function SurfaceSkyAtmosphere({ cyclePhase }: SurfaceSkyAtmosphereProps) {
  const domeRef = useRef<Mesh>(null);
  const starsRef = useRef<Points>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);
  const skyMat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uNight: new Uniform(n) },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: BackSide,
        depthWrite: false,
      }),
    [],
  );
  const domeGeo = useMemo(() => new SphereGeometry(76, 32, 16), []);
  const starGeo = useMemo(() => buildTwinkleStars(5200), []);

  useFrame((state) => {
    const night = nightBlend(cyclePhase);
    skyMat.uniforms.uNight.value = night;
    if (domeRef.current) {
      domeRef.current.position.copy(camera.position);
    }
    if (starsRef.current) {
      starsRef.current.position.copy(camera.position);
      const mat = starsRef.current.material as PointsMaterial;
      mat.opacity = 0.12 + night * 0.86;
      mat.size = 2 + night * 1.8 + Math.sin(state.clock.elapsedTime * 2) * 0.08 * night;
    }
  });

  const dayDomeOpacity = 1 - n * 0.92;

  return (
    <group renderOrder={-3}>
      {dayDomeOpacity > 0.05 ? (
        <mesh ref={domeRef} geometry={domeGeo} material={skyMat} frustumCulled={false} />
      ) : null}
      <points
        ref={starsRef}
        geometry={starGeo}
        frustumCulled={false}
        renderOrder={-2}
      >
        <pointsMaterial
          vertexColors
          size={2.4}
          sizeAttenuation={false}
          transparent
          opacity={0.2}
          depthWrite={false}
          fog={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}