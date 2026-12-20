import { useCallback, useEffect, useMemo, useState } from "react";
import { PlanetHudCanvas } from "@/components/planet-hud/PlanetHudCanvas";
import { PlanetHudOverlay } from "@/components/planet-hud/PlanetHudOverlay";
import {
  SaraktGlobeScene,
  type CameraMode,
} from "@/components/planet-hud/SaraktGlobeScene";
import {
  displacementParamsFromManifest,
  fetchPlanetHudManifest,
} from "@/lib/planet-hud/manifest";
import { loadHeightmapSamplerFromUrl } from "@/lib/planet-hud/heightmap-sampler";
import { initialBuildingStateFromPlots, setPlotBuilding } from "@/lib/planet-hud/plot-state";
import { samplePlotsFromManifest } from "@/lib/planet-hud/sample-plots";
import type {
  PlanetHudManifest,
  PlotBuildingsState,
  SamplePlotRecord,
  Wave1ModelId,
} from "@/lib/planet-hud/types";
import { PLANET_HUD_ASSET_BASE } from "@/lib/planet-hud/types";
import { manifestTextureUrl } from "@/lib/planet-hud/manifest";
import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";

function detectWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

export default function World() {
  const [webglAvailable] = useState(() => detectWebGL());
  const [manifest, setManifest] = useState<PlanetHudManifest | null>(null);
  const [sampler, setSampler] = useState<HeightmapSampler | null>(null);
  const [plots, setPlots] = useState<SamplePlotRecord[]>([]);
  const [buildingState, setBuildingState] = useState<PlotBuildingsState>({});
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("overview");
  const [focusPlotId, setFocusPlotId] = useState<string | null>(null);
  const [userPausedSpin, setUserPausedSpin] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const m = await fetchPlanetHudManifest();
        const heightUrl = manifestTextureUrl(m, "heightmap");
        const displacement = displacementParamsFromManifest(m);
        const s = await loadHeightmapSamplerFromUrl(heightUrl, displacement);
        const samplePlots = samplePlotsFromManifest(m);
        if (cancelled) return;
        setManifest(m);
        setSampler(s);
        setPlots(samplePlots);
        setBuildingState(initialBuildingStateFromPlots(samplePlots));
        setSelectedPlotId(samplePlots[0]?.id ?? null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to load planet HUD assets");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const idleSpinEnabled = useMemo(
    () => cameraMode === "overview" && !userPausedSpin,
    [cameraMode, userPausedSpin],
  );

  const handleSelectPlot = useCallback((plotId: string) => {
    setSelectedPlotId(plotId);
    setFocusPlotId(plotId);
    setCameraMode("plot-focus");
    setUserPausedSpin(true);
  }, []);

  const handleResetOrbit = useCallback(() => {
    setCameraMode("overview");
    setFocusPlotId(null);
    setUserPausedSpin(false);
  }, []);

  const handleSetBuilding = useCallback((plotId: string, buildingId: Wave1ModelId | null) => {
    setBuildingState((prev) => setPlotBuilding(prev, plotId, buildingId));
  }, []);

  const ready = manifest && sampler && plots.length > 0;

  return (
    <div className="relative -mx-[max(0px,calc((100vw-100%)/2))] w-screen max-w-[100vw] bg-[#09080c]">
      <div className="relative h-[calc(100vh-5rem)] min-h-[480px] w-full pt-2 sm:pt-4">
        {loadError ? (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[#aa84eb]">
            {loadError}
          </div>
        ) : null}

        {ready && webglAvailable ? (
          <PlanetHudCanvas className="absolute inset-0 h-full w-full">
            <SaraktGlobeScene
              manifest={manifest}
              sampler={sampler}
              plots={plots}
              buildingState={buildingState}
              selectedPlotId={selectedPlotId}
              onSelectPlot={handleSelectPlot}
              cameraMode={cameraMode}
              focusPlotId={focusPlotId}
              onUserInteract={() => setUserPausedSpin(true)}
              idleSpinEnabled={idleSpinEnabled}
            />
          </PlanetHudCanvas>
        ) : null}

        {ready ? (
          <PlanetHudOverlay
            manifest={manifest}
            plots={plots}
            selectedPlotId={selectedPlotId}
            buildingState={buildingState}
            webglAvailable={webglAvailable}
            onSelectPlot={handleSelectPlot}
            onSetBuilding={handleSetBuilding}
            onResetOrbit={handleResetOrbit}
          />
        ) : !loadError ? (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-[#9087a1]">
            Loading Sarakt Prime assets from {PLANET_HUD_ASSET_BASE}…
          </div>
        ) : null}

        {!webglAvailable && ready ? (
          <div className="absolute bottom-4 left-4 right-4 rounded-lg border border-[#282334] bg-[#100e16]/90 p-3 text-xs text-[#bbb3cc] sm:left-auto sm:right-5 sm:max-w-md">
            Preview catalog is available above. WebGL could not start on this device, so the 3D
            globe is hidden.
          </div>
        ) : null}
      </div>
    </div>
  );
}