import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  FogExp2,
  Matrix4,
  Object3D,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
  type DirectionalLight,
  type InstancedMesh,
  type Mesh,
  type PointLight,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { SurfaceSkyAtmosphere } from "@/components/world/surface/SurfaceSkyAtmosphere";
import { SurfaceSkyPlanetSprite } from "@/components/world/surface/SurfaceSkyPlanetSprite";
import { DayNightDriver } from "@/components/world/DayNightDriver";
import { WorldRendererTone } from "@/components/world/WorldRendererTone";
import { WorldScenePostProcessing } from "@/components/world/WorldScenePostProcessing";
import {
  ambientLightIntensity,
  cyclePhaseToHour,
  directionalLightIntensity,
  duskHorizonStrength,
  hemisphereIntensities,
  nightBlend,
  skyNightBlend,
  phaseLabel,
  surfaceMoonFillLightIntensity,
  sunDirectionFromPhase,
} from "@/lib/planet-hud/day-night-cycle";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";
import { writeSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { SilverRockEnvironmentProvider } from "@/components/world/surface/SilverRockEnvironmentContext";
import { AlienCampfire } from "@/components/world/surface/AlienCampfire";
import { SurfaceFloraAndRocks } from "@/components/world/surface/SurfaceFloraAndRocks";
import { SurfacePmremEnvironment } from "@/components/world/surface/SurfacePmremEnvironment";
import { SaraktWorldTextureProvider } from "@/components/world/surface/SaraktWorldTextureContext";
import { SurfaceTerrainMesh } from "@/components/world/surface/SurfaceTerrainMesh";
import { useGroundedSurfaceControls } from "@/components/world/surface/useGroundedSurfaceControls";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { SurfaceAmbientAudioDriver } from "@/components/world/surface/SurfaceAmbientAudioDriver";
import { SurfacePerfProbe } from "@/components/world/surface/SurfacePerfProbe";
import { SurfaceDistantMountains } from "@/components/world/surface/SurfaceDistantMountains";
import { SurfaceHorizonRidgelines } from "@/components/world/surface/SurfaceHorizonRidgelines";
import {
  SaraktSurfaceHorizonDebugProvider,
  useSaraktHorizonLayerVisible,
} from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";

type SaraktSurfaceSceneProps = {
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
  active: boolean;
  graphicsTierId: GraphicsTierId;
  surfaceEntered: boolean;
  ambientAudioEnabled?: boolean;
};

function SurfaceCyclePhaseFrameSync({
  active,
  cyclePhase,
}: {
  active: boolean;
  cyclePhase: number;
}) {
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    if (active) writeSurfaceFrameCyclePhase(cyclePhase);
    if (typeof document !== "undefined") {
      document.body.dataset.saraktSurfaceCycleHour = cyclePhaseToHour(cyclePhase).toFixed(2);
    }
    invalidate();
  }, [active, cyclePhase, invalidate]);
  useFrame(() => {
    if (!active) return;
    writeSurfaceFrameCyclePhase(cyclePhaseRef.current);
  }, -200);
  return null;
}

function SaraktSurfaceWorldMountProbe() {
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const debug = new URLSearchParams(window.location.search).get("saraktMountDebug") === "1";
    if (!debug) return undefined;
    const win = window as { __saraktSurfaceMounts?: number };
    win.__saraktSurfaceMounts = (win.__saraktSurfaceMounts ?? 0) + 1;
    console.info("[sarakt-surface] world mount", win.__saraktSurfaceMounts);
    return () => {
      console.info("[sarakt-surface] world unmount");
    };
  }, []);
  return null;
}

function SaraktSurfaceSceneInner({
  cyclePhase,
  autoCycleEnabled,
  onCyclePhaseChange,
  active,
  graphicsTierId,
  surfaceEntered,
  ambientAudioEnabled = false,
}: SaraktSurfaceSceneProps) {
  const skyHorizonStrip = useSaraktHorizonLayerVisible("skyHorizonStrip");
  const { camera, scene } = useThree();
  const { poseRef, pointerHandlers } = useGroundedSurfaceControls(active);
  const hemi = useMemo(() => hemisphereIntensities(cyclePhase), [cyclePhase]);
  const sunDir = useMemo(() => sunDirectionFromPhase(cyclePhase), [cyclePhase]);
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  const n = nightBlend(cyclePhase);
  const sunLightRef = useRef<DirectionalLight>(null);
  const sunTargetRef = useRef<Object3D>(null);
  const fillLightRef = useRef<DirectionalLight>(null);
  const moonLightRef = useRef<PointLight>(null);
  const surfaceRaycastRef = useRef({ rc: new Raycaster(), ndc: new Vector2() });
  const matrixScratch = useRef({
    mat: new Matrix4(),
    pos: new Vector3(),
    quat: new Quaternion(),
    scl: new Vector3(),
  });
  const fogColor = useMemo(
    () => new Color("#7a58b8").lerp(new Color("#1a1430"), n * 0.92),
    [n],
  );

  useFrame(() => {
    if (!active) return;
    const nFrame = nightBlend(cyclePhaseRef.current);
    const skyN = skyNightBlend(cyclePhaseRef.current);
    const dusk = duskHorizonStrength(cyclePhaseRef.current);
    const pose = poseRef.current;
    const look = new Vector3(
      pose.x + Math.sin(pose.yaw) * Math.cos(pose.pitch),
      pose.y + Math.sin(pose.pitch),
      pose.z + Math.cos(pose.yaw) * Math.cos(pose.pitch),
    );
    camera.position.set(pose.x, pose.y, pose.z);
    camera.lookAt(look);
    const win = window as unknown as {
      __THREE_CAMERA__?: typeof camera;
      __THREE_SCENE__?: typeof scene;
    };
    win.__THREE_CAMERA__ = camera;
    win.__THREE_SCENE__ = scene;
    const daySkyBg = new Color("#6f4eb8");
    const nightSkyBg = new Color("#09080c");
    scene.background = daySkyBg.clone().lerp(nightSkyBg, skyN * 0.95);
    if (scene.fog instanceof FogExp2) {
      const duskFog = new Color("#9a78c8").lerp(new Color("#5a4878"), dusk * 0.35);
      const fog = duskFog.clone().lerp(new Color("#1a1430"), skyN * 0.88);
      scene.fog.color.copy(fog);
      const dayDensity = 0.0034;
      const nightDensity = 0.0085;
      scene.fog.density =
        dayDensity + skyN * (nightDensity - dayDensity) - dusk * 0.0012;
    }
    const sunDirFrame = sunDirectionFromPhase(cyclePhaseRef.current);
    const sun = sunLightRef.current;
    const sunTarget = sunTargetRef.current;
    if (sun && sunTarget) {
      const daySunScale = 0.12 + skyN * 0.78 + dusk * 0.28;
      const keyMul = 0.34 + skyN * 0.52 + dusk * 0.32;
      sun.intensity =
        directionalLightIntensity(cyclePhaseRef.current) * daySunScale * keyMul;
      sun.color.set("#fff8f0").lerp(new Color("#b8c8ff"), nFrame * 0.72);
      const ty = surfaceTerrainHeight(pose.x, pose.z) + 0.2;
      sunTarget.position.set(pose.x, ty, pose.z);
      sun.position.set(
        sunTarget.position.x + sunDirFrame[0] * 38,
        sunTarget.position.y + Math.max(12, sunDirFrame[1] * 38),
        sunTarget.position.z + sunDirFrame[2] * 38,
      );
      const cam = sun.shadow.camera;
      cam.left = -96;
      cam.right = 96;
      cam.top = 96;
      cam.bottom = -96;
      cam.near = 0.5;
      cam.far = 220;
      cam.updateProjectionMatrix();
      sun.target.updateMatrixWorld();
    }
    const fill = fillLightRef.current;
    if (fill) {
      fill.position.set(
        pose.x - sunDirFrame[0] * 22,
        pose.y + 18,
        pose.z - sunDirFrame[2] * 22,
      );
      fill.intensity =
        directionalLightIntensity(cyclePhaseRef.current) *
        (0.22 * (1 - nFrame * 0.35) + nFrame * 0.08);
    }
    const moon = moonLightRef.current;
    if (moon) {
      moon.position.set(pose.x + 0.2, pose.y + 26, pose.z + 0.4);
      moon.intensity = surfaceMoonFillLightIntensity(cyclePhaseRef.current);
    }

    if (typeof window !== "undefined") {
      const { rc, ndc } = surfaceRaycastRef.current;
      const scratch = matrixScratch.current;
      (
        window as unknown as {
          __SARAKT_SURFACE_RAYCAST_PX__?: (
            px: number,
            py: number,
            frameW: number,
            frameH: number,
          ) => Record<string, unknown>;
        }
      ).__SARAKT_SURFACE_RAYCAST_PX__ = (px, py, frameW, frameH) => {
        ndc.set((px / frameW) * 2 - 1, -(py / frameH) * 2 + 1);
        rc.setFromCamera(ndc, camera);
        const hits = rc.intersectObject(scene, true);
        const hit = hits.find((h) => h.object.visible) ?? hits[0];
        if (!hit) return { error: "no hits", hitCount: hits.length };
        const hitSummaries = hits.slice(0, 8).map((h) => {
          const chains: string[] = [];
          for (let p = h.object.parent; p; p = p.parent) {
            chains.push(p.name ? `${p.type}:${p.name}` : p.type);
            if (chains.length > 10) break;
          }
          const m = Array.isArray((h.object as Mesh).material)
            ? (h.object as Mesh).material[0]
            : (h.object as Mesh).material;
          return {
            distance: h.distance,
            type: h.object.type,
            name: h.object.name || "(unnamed)",
            parentChain: chains,
            mat: m ? (m as { type?: string }).type : null,
            color: (m as { color?: Color })?.color?.getHexString?.() ?? null,
          };
        });
        const obj = hit.object;
        const meshLike = obj as Mesh;
        const mat = Array.isArray(meshLike.material)
          ? meshLike.material[0]
          : meshLike.material;
        const parentChain: string[] = [];
        for (let p = obj.parent; p; p = p.parent) {
          const label = p.name ? `${p.type}:${p.name}` : p.type;
          parentChain.push(label);
          if (parentChain.length > 12) break;
        }
        const payload: Record<string, unknown> = {
          hitCount: hits.length,
          allHits: hitSummaries,
          distance: hit.distance,
          point: { x: hit.point.x, y: hit.point.y, z: hit.point.z },
          object: {
            name: obj.name || "(unnamed)",
            type: obj.type,
            userData: { ...obj.userData },
            isInstancedMesh: "isInstancedMesh" in obj && (obj as InstancedMesh).isInstancedMesh,
            instanceId: hit.instanceId ?? null,
            parentType: obj.parent?.type ?? null,
            parentChain,
          },
          material: mat
            ? { type: (mat as { type?: string }).type, color: (mat as { color?: Color }).color?.getHexString?.() }
            : null,
        };
        if ("isInstancedMesh" in obj && (obj as InstancedMesh).isInstancedMesh && hit.instanceId != null) {
          (obj as InstancedMesh).getMatrixAt(hit.instanceId, scratch.mat);
          scratch.mat.decompose(scratch.pos, scratch.quat, scratch.scl);
          payload.instanceMatrixScale = { x: scratch.scl.x, y: scratch.scl.y, z: scratch.scl.z };
          payload.instancePosition = { x: scratch.pos.x, y: scratch.pos.y, z: scratch.pos.z };
        }
        return payload;
      };

      const biomeScratch = {
        mat: new Matrix4(),
        pos: new Vector3(),
        quat: new Quaternion(),
        scl: new Vector3(),
      };
      (
        window as unknown as {
          __SARAKT_BIOME_INSTANCES__?: () => Record<string, unknown>[];
        }
      ).__SARAKT_BIOME_INSTANCES__ = () => {
        const rows: Record<string, unknown>[] = [];
        scene.traverse((obj) => {
          if (!("isInstancedMesh" in obj) || !(obj as InstancedMesh).isInstancedMesh) return;
          const mesh = obj as InstancedMesh;
          const name = mesh.name ?? "";
          if (!name.startsWith("Sarakt")) return;
          const mat0 = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          const positions: { x: number; y: number; z: number }[] = [];
          const n = Math.min(3, mesh.count);
          for (let i = 0; i < n; i++) {
            mesh.getMatrixAt(i, biomeScratch.mat);
            biomeScratch.mat.decompose(biomeScratch.pos, biomeScratch.quat, biomeScratch.scl);
            positions.push({
              x: biomeScratch.pos.x,
              y: biomeScratch.pos.y,
              z: biomeScratch.pos.z,
            });
          }
          rows.push({
            name,
            count: mesh.count,
            bufferInstances: mesh.instanceMatrix?.count ?? null,
            visible: mesh.visible,
            frustumCulled: mesh.frustumCulled,
            parentName: mesh.parent?.name ?? null,
            inSceneGraph: mesh.parent !== null,
            material: mat0
              ? {
                  type: (mat0 as { type?: string }).type,
                  visible: (mat0 as { visible?: boolean }).visible ?? true,
                  opacity: (mat0 as { opacity?: number }).opacity ?? 1,
                }
              : null,
            sampleWorldPositions: positions,
          });
        });
        return rows;
      };
    }
  });

  useLayoutEffect(() => {
    if (!active) return;
    const nLayout = nightBlend(cyclePhase);
    const daySkyBg = new Color("#6f4eb8");
    const nightSkyBg = new Color("#08070d");
    scene.background = daySkyBg.clone().lerp(nightSkyBg, nLayout * 0.94);
    const dayDensity = 0.0034;
    const nightDensity = 0.0085;
    const fog = new Color("#7a58b8").lerp(new Color("#1a1430"), nLayout * 0.92);
    scene.fog = new FogExp2(fog.getHex(), dayDensity + nLayout * (nightDensity - dayDensity));
  }, [active, cyclePhase, scene]);

  useEffect(() => {
    if (!active) return;
    return () => {
      scene.fog = null;
    };
  }, [active, scene]);

  const campfires: [number, number, number][] = useMemo(
    () => [
      [0.5, surfaceTerrainHeight(0.5, -2), -2],
      [2.5, surfaceTerrainHeight(2.5, -4), -4],
      [-3, surfaceTerrainHeight(-3, 2), 2],
    ],
    [],
  );

  if (!active) return null;

  return (
    <>
      <SurfaceCyclePhaseFrameSync active={active} cyclePhase={cyclePhase} />
      {ambientAudioEnabled ? (
        <SurfaceAmbientAudioDriver
          active={active}
          audioEnabled
          cyclePhase={cyclePhase}
          poseRef={poseRef}
        />
      ) : null}
      <WorldRendererTone active={active} cyclePhase={cyclePhase} />
      <SurfacePmremEnvironment active={active} cyclePhase={cyclePhase} />
      <WorldScenePostProcessing
        enabled={active}
        graphicsTierId={graphicsTierId}
        cyclePhase={cyclePhase}
      />
      <SaraktWorldTextureProvider active={active && surfaceEntered}>
        <SilverRockEnvironmentProvider active={active && surfaceEntered}>
        <group {...pointerHandlers}>
          <SaraktSurfaceWorldMountProbe />
          <SurfacePerfProbe graphicsTierId={graphicsTierId} active={active} />
          <DayNightDriver
            autoCycleEnabled={autoCycleEnabled}
            cyclePhase={cyclePhase}
            onCyclePhaseChange={onCyclePhaseChange}
          />
          <SurfaceSkyAtmosphere
            cyclePhase={cyclePhase}
            horizonStripMix={skyHorizonStrip ? 1 : 0}
          />
          <SurfaceSkyPlanetSprite cyclePhase={cyclePhase} />
          <ambientLight intensity={ambientLightIntensity(cyclePhase)} />
          <hemisphereLight
            args={[hemi.skyColor, hemi.groundColor, hemi.intensity]}
            position={[0, 50, 0]}
          />
          <directionalLight
            ref={sunLightRef}
            position={[sunDir[0] * 40, sunDir[1] * 40, sunDir[2] * 40]}
            intensity={
              directionalLightIntensity(cyclePhase) *
              (0.1 + nightBlend(cyclePhase) * 0.9) *
              (0.32 + nightBlend(cyclePhase) * 0.68)
            }
            castShadow={false}
            shadow-mapSize-width={graphicsTierId === "high" ? 2048 : 512}
            shadow-mapSize-height={graphicsTierId === "high" ? 2048 : 512}
            shadow-camera-left={-96}
            shadow-camera-right={96}
            shadow-camera-top={96}
            shadow-camera-bottom={-96}
            shadow-camera-near={0.5}
            shadow-camera-far={160}
            shadow-radius={3}
            shadow-bias={-0.00012}
            shadow-normalBias={0.04}
          >
            <object3D ref={sunTargetRef} position={[0, 0, -12]} />
          </directionalLight>
          <directionalLight
            ref={fillLightRef}
            position={[-sunDir[0] * 24, 20, -sunDir[2] * 24]}
            intensity={
              directionalLightIntensity(cyclePhase) *
              (0.22 * (1 - nightBlend(cyclePhase) * 0.35) + nightBlend(cyclePhase) * 0.08)
            }
            color="#d4cce8"
            castShadow={false}
          />
          <pointLight
            ref={moonLightRef}
            position={[6, 24, -16]}
            intensity={surfaceMoonFillLightIntensity(cyclePhase)}
            color="#c8b8ff"
            distance={90}
            decay={1.5}
          />
          <SurfaceDistantMountains cyclePhase={cyclePhase} />
          <SurfaceHorizonRidgelines cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
          <SurfaceTerrainMesh cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
          <SurfaceFloraAndRocks
            key={`sarakt-flora-${phaseLabel(cyclePhase)}`}
            cyclePhase={cyclePhase}
            graphicsTierId={graphicsTierId}
            surfaceEntered={surfaceEntered}
          />
          {campfires.map((pos, i) => (
            <AlienCampfire key={`fire-${i}`} position={pos} cyclePhase={cyclePhase} />
          ))}
        </group>
        </SilverRockEnvironmentProvider>
      </SaraktWorldTextureProvider>
    </>
  );
}

export function SaraktSurfaceScene(props: SaraktSurfaceSceneProps) {
  return (
    <SaraktSurfaceHorizonDebugProvider>
      <SaraktSurfaceSceneInner {...props} />
    </SaraktSurfaceHorizonDebugProvider>
  );
}