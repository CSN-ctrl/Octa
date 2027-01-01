import { createPortal, useThree } from "@react-three/fiber";
import { useEffect, type ReactNode } from "react";

/** Attach HUD meshes to the active perspective camera (R3F default camera is not in the scene graph). */
export function SurfaceCameraPortal({ children }: { children: ReactNode }) {
  const { camera, scene } = useThree();

  useEffect(() => {
    if (camera.parent !== scene) {
      scene.add(camera);
    }
  }, [camera, scene]);

  return createPortal(children, camera);
}