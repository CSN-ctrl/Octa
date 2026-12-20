import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
} from "three";
import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";
import { displaceUnitSphereVertex } from "@/lib/planet-hud/heightmap-sampler";
import type { PlanetHudManifest } from "@/lib/planet-hud/types";

export type PlanetPbrTextures = {
  albedo: Texture;
  roughness: Texture;
  normal: Texture;
  night: Texture;
};

type SaraktPlanetMeshProps = {
  sampler: HeightmapSampler;
  manifest: PlanetHudManifest;
  textures: PlanetPbrTextures;
  sunDirection: Vector3;
};

export function SaraktPlanetMesh({
  sampler,
  manifest,
  textures,
  sunDirection,
}: SaraktPlanetMeshProps) {
  const meshRef = useRef<Mesh>(null);
  const sunDirRef = useRef(sunDirection.clone());
  const { pbr } = manifest;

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
    const { albedo, roughness, normal, night } = textures;
    albedo.colorSpace = SRGBColorSpace;
    night.colorSpace = SRGBColorSpace;
    roughness.colorSpace = NoColorSpace;
    normal.colorSpace = NoColorSpace;

    const mat = new MeshStandardMaterial({
      map: albedo,
      normalMap: normal,
      normalScale: new Vector2(pbr.normalScale[0], pbr.normalScale[1]),
      roughnessMap: roughness,
      roughness: 1,
      metalness: pbr.metalness,
      emissiveMap: night,
      emissive: new Color(pbr.emissiveColor),
      emissiveIntensity: pbr.emissiveIntensity,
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
  }, [textures, pbr]);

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