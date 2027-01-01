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
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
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
  g.addColorStop(0, "rgba(210, 198, 236, 0.7)");
  g.addColorStop(0.55, "rgba(190, 178, 220, 0.45)");
  g.addColorStop(0.82, "rgba(160, 150, 195, 0.12)");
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
        opacity: 0.3,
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
    const night = skyNightBlend(readSurfaceFrameCyclePhase());
    const dist = 58;
    const vFov = perspectiveCameraFovRad(camera);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * perspectiveCameraAspect(camera));
    const angularRadius = (2.15 * Math.PI) / 180;
    const discSize = Math.tan(angularRadius) * dist * 2.0;
    const screenY = 0.84;
    const screenX = 0.11;
    const thetaY = (screenY - 0.5) * vFov;
    const localY = Math.tan(thetaY) * dist;
    const localX = -Math.tan(hFov / 2) * dist * (1 - screenX * 2);

    mesh.position.set(localX, localY, -dist);
    mesh.scale.set(discSize, discSize, 1);
    mat.opacity = 0.28 + night * 0.2;
  });

  return (
    <mesh ref={meshRef} material={mat} renderOrder={15} frustumCulled={false}>
      <circleGeometry args={[0.5, 48]} />
    </mesh>
  );
}

/** Camera-fixed sky planet (~2.5°), upper-left sky. */
export function SurfaceSkyPlanetSprite({ cyclePhase }: SurfaceSkyPlanetSpriteProps) {
  return (
    <SurfaceCameraPortal>
      <SkyPlanetDisc cyclePhase={cyclePhase} />
    </SurfaceCameraPortal>
  );
}