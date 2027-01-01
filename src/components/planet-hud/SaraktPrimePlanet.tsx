import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Color, Mesh, MeshStandardMaterial } from "three";
import { planetModelUrl } from "@/lib/planet-hud/manifest";
import type { PlanetHudManifest } from "@/lib/planet-hud/types";

type SaraktPrimePlanetProps = {
  manifest: PlanetHudManifest;
  normalMapsEnabled: boolean;
  cityEmissiveIntensity?: number;
  surfaceEmissiveIntensity?: number;
};

const SURFACE_VIOLET = new Color("#6d2cdd");
const SURFACE_PLUM = new Color("#4a3858");

function isCityMesh(meshName: string, matName: string): boolean {
  return /golden|city|spire/i.test(meshName) || /golden|city|spire/i.test(matName);
}

/** dac0fef orbital GLTF wiring + surface colour lerp toward violet/plum (maps/normals/emissive unchanged). */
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
        const matName = mat.name ?? "";
        const isCity = isCityMesh(meshName, matName);
        if (mat.emissiveMap) {
          mat.emissiveIntensity = isCity
            ? Math.min(cityEmissiveIntensity, 0.42)
            : surfaceEmissiveIntensity;
        }
        if (!isCity) {
          const tinted = mat.color.clone();
          tinted.lerp(SURFACE_VIOLET, 0.26);
          tinted.lerp(SURFACE_PLUM, 0.1);
          mat.color.copy(tinted);
        }
        mat.toneMapped = true;
        mat.needsUpdate = true;
      }
    });
  }, [planet, normalMapsEnabled, cityEmissiveIntensity, surfaceEmissiveIntensity]);

  return <primitive object={planet} />;
}

export function preloadPlanetModel(manifest: PlanetHudManifest) {
  useGLTF.preload(planetModelUrl(manifest));
}