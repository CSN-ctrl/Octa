import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
} from "three";
import { skyNightBlend } from "@/lib/planet-hud/day-night-cycle";
import { SurfaceCameraPortal } from "@/components/world/surface/SurfaceCameraPortal";
import {
  perspectiveCameraAspect,
  perspectiveCameraFovRad,
} from "@/lib/world/surface-perspective-camera";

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

function SkyPlanetDisc({ cyclePhase }: SurfaceSkyPlanetSpriteProps) {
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
        depthTest: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [map],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const night = skyNightBlend(cyclePhase);
    const dist = 42;
    const vFov = perspectiveCameraFovRad(camera);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * perspectiveCameraAspect(camera));
    const angularRadius = (3.6 * Math.PI) / 180;
    const discSize = Math.tan(angularRadius) * dist * 2.2;
    const localX = -Math.tan(hFov / 2) * dist * 0.34;
    const localY = Math.tan(vFov / 2) * dist * 0.3;

    mesh.position.set(localX, localY, -dist);
    mesh.scale.set(discSize, discSize, 1);
    mat.opacity = 0.35 + night * 0.25;
  });

  return (
    <mesh ref={meshRef} material={mat} renderOrder={15} frustumCulled={false}>
      <circleGeometry args={[0.5, 48]} />
    </mesh>
  );
}

/** Camera-fixed sky planet (~3.5°), upper-left third. */
export function SurfaceSkyPlanetSprite({ cyclePhase }: SurfaceSkyPlanetSpriteProps) {
  return (
    <SurfaceCameraPortal>
      <SkyPlanetDisc cyclePhase={cyclePhase} />
    </SurfaceCameraPortal>
  );
}