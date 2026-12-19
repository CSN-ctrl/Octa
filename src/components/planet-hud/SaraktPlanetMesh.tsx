import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
} from "three";
import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";
import { displaceUnitSphereVertex } from "@/lib/planet-hud/heightmap-sampler";

type SaraktPlanetMeshProps = {
  sampler: HeightmapSampler;
  albedoMap: Texture;
  nightMap: Texture;
  sunDirection: Vector3;
};

export function SaraktPlanetMesh({ sampler, albedoMap, nightMap, sunDirection }: SaraktPlanetMeshProps) {
  const meshRef = useRef<Mesh>(null);
  const sunDirRef = useRef(sunDirection.clone());

  const geometry = useMemo(() => {
    const geo = new SphereGeometry(1, 160, 80);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const [dx, dy, dz] = displaceUnitSphereVertex(x, y, z, sampler);
      pos.setXYZ(i, dx, dy, dz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, [sampler]);

  const material = useMemo(() => {
    albedoMap.colorSpace = SRGBColorSpace;
    nightMap.colorSpace = SRGBColorSpace;
    const mat = new MeshStandardMaterial({
      map: albedoMap,
      emissiveMap: nightMap,
      emissive: new Color("#ffffff"),
      emissiveIntensity: 1,
      roughness: 0.92,
      metalness: 0.04,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = { value: sunDirRef.current };
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uSunDir;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float ndotl = dot(normalize(vNormal), normalize(uSunDir));
        float nightSide = smoothstep(0.25, -0.45, ndotl);
        totalEmissiveRadiance *= nightSide;`,
      );
    };

    return mat;
  }, [albedoMap, nightMap]);

  useFrame(() => {
    sunDirRef.current.copy(sunDirection).normalize();
  });

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return (
    <mesh ref={meshRef} geometry={geometry} material={material} castShadow receiveShadow />
  );
}