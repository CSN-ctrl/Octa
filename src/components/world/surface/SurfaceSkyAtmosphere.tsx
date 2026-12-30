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

float skyHash(vec2 p) {
  return fract(sin(dot(p, vec2(43.12, 17.91))) * 104729.0);
}

void main() {
  vec3 dir = normalize(vWorld);
  float h = dir.y * 0.5 + 0.5;
  vec3 zenith = mix(vec3(0.09, 0.08, 0.17), vec3(0.03, 0.02, 0.06), uNight);
  vec3 mid = mix(vec3(0.17, 0.12, 0.34), vec3(0.06, 0.03, 0.12), uNight);
  vec3 horizon = mix(vec3(0.38, 0.22, 0.58), vec3(0.12, 0.06, 0.22), uNight);
  vec3 glow = mix(vec3(0.55, 0.32, 0.72), vec3(0.08, 0.04, 0.14), uNight);
  vec3 col = mix(zenith, mid, smoothstep(0.0, 0.55, h));
  col = mix(col, horizon, smoothstep(0.45, 0.92, h));
  col += glow * smoothstep(0.78, 1.0, h) * (0.18 + (1.0 - uNight) * 0.28);

  float clouds = smoothstep(0.52, 0.88, skyHash(dir.xz * 40.0 + vec2(dir.y * 3.0)));
  clouds *= smoothstep(0.35, 0.72, h);
  col = mix(col, mix(vec3(0.62, 0.48, 0.82), vec3(0.18, 0.12, 0.28), uNight), clouds * 0.35);

  vec3 nebula = vec3(0.45, 0.18, 0.62) * smoothstep(0.15, 0.55, skyHash(dir.xy * 8.0));
  col += nebula * (0.06 + uNight * 0.12) * smoothstep(0.55, 1.0, h);

  vec2 p1 = normalize(dir.xz + 0.001);
  float dotP1 = dot(dir, normalize(vec3(p1.x, 0.22, p1.y)));
  col += vec3(0.55, 0.62, 0.92) * smoothstep(0.9982, 0.9995, dotP1) * (0.35 + uNight * 0.2);

  vec2 p2 = vec2(0.82, -0.42);
  float dotP2 = dot(dir, normalize(vec3(p2.x, 0.15, p2.y)));
  col += vec3(0.72, 0.42, 0.86) * smoothstep(0.9985, 0.9996, dotP2) * (0.28 + uNight * 0.15);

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