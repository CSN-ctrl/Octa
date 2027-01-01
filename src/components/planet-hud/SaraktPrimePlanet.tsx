import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Mesh, MeshStandardMaterial } from "three";
import { planetModelUrl } from "@/lib/planet-hud/manifest";
import type { PlanetHudManifest } from "@/lib/planet-hud/types";
import { paintSaraktPrimePlanetMesh } from "@/lib/world/sarakt-prime-planet-paint";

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
        const isCity =
          /golden|city|spire/i.test(meshName) || /golden|city/i.test(mat.name ?? "");
        if (mat.emissiveMap && isCity) {
          mat.emissiveIntensity = cityEmissiveIntensity;
        }
        mat.needsUpdate = true;
      }
    });
    paintSaraktPrimePlanetMesh(planet, {
      cityEmissiveIntensity: Math.min(cityEmissiveIntensity, 0.42),
    });
  }, [planet, normalMapsEnabled, cityEmissiveIntensity, surfaceEmissiveIntensity]);

  return <primitive object={planet} />;
}

export function preloadPlanetModel(manifest: PlanetHudManifest) {
  useGLTF.preload(planetModelUrl(manifest));
}