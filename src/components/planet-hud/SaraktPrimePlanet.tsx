import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Mesh, MeshStandardMaterial } from "three";
import { planetModelUrl } from "@/lib/planet-hud/manifest";
import type { PlanetHudManifest } from "@/lib/planet-hud/types";

type SaraktPrimePlanetProps = {
  manifest: PlanetHudManifest;
  normalMapsEnabled: boolean;
  cityEmissiveIntensity?: number;
  surfaceEmissiveIntensity?: number;
};

export function SaraktPrimePlanet({
  manifest,
  normalMapsEnabled,
  cityEmissiveIntensity = 1.2,
  surfaceEmissiveIntensity = 0.5,
}: SaraktPrimePlanetProps) {
  const url = planetModelUrl(manifest);
  const { scene } = useGLTF(url);
  const planet = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    planet.traverse((obj) => {
      if (!(obj instanceof Mesh)) return;
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      const meshName = obj.name ?? "";
      for (const mat of materials) {
        if (!(mat instanceof MeshStandardMaterial)) continue;
        if (mat.normalMap) {
          const sx = normalMapsEnabled ? 1 : 0;
          mat.normalScale.set(sx, sx);
        }
        if (mat.emissiveMap) {
          const isCity =
            /golden|city|spire/i.test(meshName) || /golden|city/i.test(mat.name ?? "");
          mat.emissiveIntensity = isCity ? cityEmissiveIntensity : surfaceEmissiveIntensity;
        }
        mat.needsUpdate = true;
      }
    });
  }, [planet, normalMapsEnabled, cityEmissiveIntensity, surfaceEmissiveIntensity]);

  return <primitive object={planet} />;
}

export function preloadPlanetModel(manifest: PlanetHudManifest) {
  useGLTF.preload(planetModelUrl(manifest));
}