import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
} from "three";
import { skyNightBlend } from "@/lib/planet-hud/day-night-cycle";

function planetDiscTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(232, 224, 248, 0.95)");
  g.addColorStop(0.55, "rgba(210, 198, 236, 0.82)");
  g.addColorStop(0.78, "rgba(178, 168, 210, 0.35)");
  g.addColorStop(1, "rgba(140, 130, 180, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

type SurfaceSkyPlanetSpriteProps = {
  cyclePhase: number;
};

/** Camera-fixed sky planet (~3.5°), upper-left third, fog/depth off. */
export function SurfaceSkyPlanetSprite({ cyclePhase }: SurfaceSkyPlanetSpriteProps) {
  const rigRef = useRef<Group>(null);
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();

  const map = useMemo(() => planetDiscTexture(), []);
  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        map,
        transparent: true,
        opacity: 0.35,
        fog: false,
        depthTest: false,
        depthWrite: false,
      }),
    [map],
  );

  useFrame(() => {
    const rig = rigRef.current;
    if (!rig) return;
    const night = skyNightBlend(cyclePhase);
    const dist = 96;
    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const angularRadius = (3.5 * Math.PI) / 180;
    const discSize = Math.tan(angularRadius) * dist * 2;
    const leftFrac = 0.28;
    const upFrac = 0.28;
    const localX = -Math.tan(hFov / 2) * dist * leftFrac;
    const localY = Math.tan(vFov / 2) * dist * upFrac;

    rig.position.copy(camera.position);
    rig.quaternion.copy(camera.quaternion);
    const child = rig.children[0] as Mesh | undefined;
    if (child) {
      child.position.set(localX, localY, -dist);
      child.scale.set(discSize, discSize, 1);
    }
    mat.opacity = 0.35 + night * 0.25;
    mat.color.setRGB(0.92 + night * 0.06, 0.88 + night * 0.08, 0.98);
  });

  return (
    <group ref={rigRef} renderOrder={-1}>
      <mesh ref={meshRef} material={mat} renderOrder={-1} frustumCulled={false}>
        <circleGeometry args={[0.5, 48]} />
      </mesh>
    </group>
  );
}