import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Mesh, MeshStandardMaterial } from "three";
import { planetModelUrl } from "@/lib/planet-hud/manifest";
import type { PlanetHudManifest } from "@/lib/planet-hud/types";

type SaraktPrimePlanetProps = {
  manifest: PlanetHudManifest;
  normalMapsEnabled: boolean;
};

export function SaraktPrimePlanet({ manifest, normalMapsEnabled }: SaraktPrimePlanetProps) {
  const url = planetModelUrl(manifest);
  const { scene } = useGLTF(url);
  const planet = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    planet.traverse((obj) => {
      if (!(obj instanceof Mesh)) return;
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (!(mat instanceof MeshStandardMaterial)) continue;
        if (mat.normalMap) {
          const sx = normalMapsEnabled ? 1 : 0;
          mat.normalScale.set(sx, sx);
        }
        mat.needsUpdate = true;
      }
    });
  }, [planet, normalMapsEnabled]);

  return <primitive object={planet} />;
}

export function preloadPlanetModel(manifest: PlanetHudManifest) {
  useGLTF.preload(planetModelUrl(manifest));
}