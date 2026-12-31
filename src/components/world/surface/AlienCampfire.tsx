import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  PointLight,
  Points,
  PointsMaterial,
  PlaneGeometry,
} from "three";
import { alienFirePalette } from "@/lib/world/canonical-alien-fire";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { createCampfireFlameMaterial } from "@/components/world/surface/shaders/campfire-flame-shader";

type AlienCampfireProps = {
  position: [number, number, number];
  cyclePhase: number;
};

const flameGeo = new PlaneGeometry(0.52, 0.78, 1, 1);

export function AlienCampfire({ position, cyclePhase }: AlienCampfireProps) {
  const groupRef = useRef<Group>(null);
  const emberRef = useRef<Points>(null);
  const lightRef = useRef<PointLight>(null);
  const flameMats = useMemo(() => [0, 1, 2].map(() => createCampfireFlameMaterial()), []);
  const smokeMat = useMemo(
    () =>
      createCampfireFlameMaterial().clone()
      // smoke uses same shader with low intensity — tuned per-frame
    ,
    [],
  );

  const emberGeo = useMemo(() => {
    const arr = new Float32Array(48);
    for (let i = 0; i < 16; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.3;
      arr[i * 3 + 1] = Math.random() * 0.65;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(arr, 3));
    return geo;
  }, []);

  useFrame((state) => {
    const pal = alienFirePalette(readSurfaceFrameCyclePhase());
    const t = state.clock.elapsedTime;
    const pulse = 0.86 + Math.sin(t * 4.5) * 0.14;
    const core = pal.core;
    const mid = pal.mid;
    const outerHex = readSurfaceFrameCyclePhase() > 0.5 ? "#7a0b12" : "#c04890";
    const outer = new Color(outerHex);

    if (lightRef.current) {
      lightRef.current.color.set(pal.pointLight);
      lightRef.current.intensity = 2.6 * pal.emissiveIntensity * pulse;
    }

    flameMats.forEach((mat, idx) => {
      mat.uniforms.uTime.value = t + idx * 0.17;
      mat.uniforms.uCore.value.set(core);
      mat.uniforms.uMid.value.set(mid);
      mat.uniforms.uOuter.value.copy(outer);
      mat.uniforms.uIntensity.value = pal.emissiveIntensity * pulse;
    });
    smokeMat.uniforms.uTime.value = t * 0.45;
    smokeMat.uniforms.uCore.value.set(mid);
    smokeMat.uniforms.uMid.value.set(mid);
    smokeMat.uniforms.uOuter.value.set("#1a1020");
    smokeMat.uniforms.uIntensity.value = 0.22 * pulse;

    if (emberRef.current) {
      emberRef.current.position.y = 0.22 + Math.sin(t * 3) * 0.05;
      const mat = emberRef.current.material as PointsMaterial;
      mat.color.set(pal.highlight);
      mat.opacity = 0.78 * pulse;
    }
  });

  return (
    <group position={position}>
      <group ref={groupRef} position={[0, 0.06, 0]}>
        {[0, 1, 2].map((i) => {
          const angle = (i / 3) * Math.PI;
          return (
            <mesh
              key={i}
              geometry={flameGeo}
              position={[Math.cos(angle) * 0.04, 0.32, Math.sin(angle) * 0.04]}
              rotation={[0, angle, 0]}
              material={flameMats[i]}
            />
          );
        })}
        <mesh geometry={flameGeo} rotation={[0, Math.PI / 2, 0]} position={[0, 0.34, 0]} material={flameMats[0]} />
        <mesh
          geometry={flameGeo}
          scale={[0.85, 1.15, 1]}
          position={[0, 0.75, 0]}
          material={smokeMat}
        />
      </group>
      <points ref={emberRef} geometry={emberGeo} position={[0, 0.18, 0]}>
        <pointsMaterial
          size={3.1}
          sizeAttenuation={false}
          color={alienFirePalette(cyclePhase).highlight}
          transparent
          opacity={0.82}
          depthWrite={false}
          fog={false}
        />
      </points>
      <pointLight ref={lightRef} distance={16} decay={2} color={alienFirePalette(cyclePhase).pointLight} />
    </group>
  );
}