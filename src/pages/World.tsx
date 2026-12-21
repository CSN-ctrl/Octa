import { useCallback, useEffect, useMemo, useState } from "react";
import { PlanetHudCanvas } from "@/components/planet-hud/PlanetHudCanvas";
import { PlanetHudOverlay } from "@/components/planet-hud/PlanetHudOverlay";
import {
  SaraktGlobeScene,
  type CameraMode,
} from "@/components/planet-hud/SaraktGlobeScene";
import { fetchPlanetHudManifest } from "@/lib/planet-hud/manifest";
import {
  DEFAULT_GRAPHICS_TIER,
  downgradeTier,
  graphicsTierSettingsFromManifest,
} from "@/lib/planet-hud/graphics-tier";
import { initialBuildingStateFromPlots, setPlotBuilding } from "@/lib/planet-hud/plot-state";
import { samplePlotsFromManifest } from "@/lib/planet-hud/sample-plots";
import type {
  GraphicsTierId,
  PlanetHudManifest,
  PlotBuildingsState,
  SamplePlotRecord,
  Wave1ModelId,
} from "@/lib/planet-hud/types";
import { PLANET_HUD_ASSET_BASE } from "@/lib/planet-hud/types";
import { hourToCyclePhase } from "@/lib/planet-hud/day-night-cycle";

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
  const [plots, setPlots] = useState<SamplePlotRecord[]>([]);
  const [buildingState, setBuildingState] = useState<PlotBuildingsState>({});
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("overview");
  const [focusPlotId, setFocusPlotId] = useState<string | null>(null);
  const [userPausedSpin, setUserPausedSpin] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [graphicsTierId, setGraphicsTierId] = useState<GraphicsTierId>(DEFAULT_GRAPHICS_TIER);
  const [autoTierNotice, setAutoTierNotice] = useState(false);
  const [manualTierLocked, setManualTierLocked] = useState(false);
  const [userHasInteracted, setUserHasInteracted] = useState(false);
  const [cyclePhase, setCyclePhase] = useState(() => hourToCyclePhase(14));
  const [autoCycleEnabled, setAutoCycleEnabled] = useState(true);
  const [cameraRigToken, setCameraRigToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const m = await fetchPlanetHudManifest();
        const samplePlots = samplePlotsFromManifest(m);
        if (cancelled) return;
        setManifest(m);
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

  const graphicsTier = useMemo(() => {
    if (!manifest) return null;
    return graphicsTierSettingsFromManifest(manifest, graphicsTierId);
  }, [manifest, graphicsTierId]);

  const idleSpinEnabled = useMemo(
    () => cameraMode === "overview" && !userPausedSpin,
    [cameraMode, userPausedSpin],
  );

  const handleSelectPlot = useCallback((plotId: string) => {
    setUserHasInteracted(true);
    setSelectedPlotId(plotId);
    setFocusPlotId(plotId);
    setCameraMode("plot-focus");
    setUserPausedSpin(true);
    setCameraRigToken((t) => t + 1);
  }, []);

  const handleCyclePhaseChange = useCallback((phase: number) => {
    setCyclePhase(phase);
    setAutoCycleEnabled(false);
  }, []);

  const handleResetOrbit = useCallback(() => {
    setCameraMode("overview");
    setFocusPlotId(null);
    setUserPausedSpin(false);
    setCameraRigToken((t) => t + 1);
  }, []);

  const handleSetBuilding = useCallback((plotId: string, buildingId: Wave1ModelId | null) => {
    setBuildingState((prev) => setPlotBuilding(prev, plotId, buildingId));
  }, []);

  const handleGraphicsTierChange = useCallback((tier: GraphicsTierId) => {
    setUserHasInteracted(true);
    setManualTierLocked(true);
    setGraphicsTierId(tier);
    setAutoTierNotice(false);
  }, []);

  const handleAutoDowngrade = useCallback(() => {
    if (manualTierLocked || !userHasInteracted) return;
    const next = downgradeTier(graphicsTierId);
    if (!next) return;
    setGraphicsTierId(next);
    setAutoTierNotice(true);
  }, [graphicsTierId, manualTierLocked, userHasInteracted]);

  const ready = manifest && plots.length > 0 && graphicsTier;

  return (
    <div className="relative -mx-[max(0px,calc((100vw-100%)/2))] w-screen max-w-[100vw] bg-[#09080c]">
      <div className="relative h-[calc(100vh-5rem)] min-h-[480px] w-full pt-2 sm:pt-4">
        {loadError ? (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-[#aa84eb]">
            {loadError}
          </div>
        ) : null}

        {ready && webglAvailable ? (
          <PlanetHudCanvas className="absolute inset-0 h-full w-full" graphicsTier={graphicsTier}>
            <SaraktGlobeScene
              manifest={manifest}
              plots={plots}
              buildingState={buildingState}
              selectedPlotId={selectedPlotId}
              onSelectPlot={handleSelectPlot}
              cameraMode={cameraMode}
              focusPlotId={focusPlotId}
              onUserInteract={() => {
                setUserHasInteracted(true);
                setUserPausedSpin(true);
              }}
              idleSpinEnabled={idleSpinEnabled}
              graphicsTier={graphicsTier}
              graphicsTierId={graphicsTierId}
              onAutoDowngrade={handleAutoDowngrade}
              autoDowngradeEnabled={!manualTierLocked && userHasInteracted}
              userHasInteracted={userHasInteracted}
              cyclePhase={cyclePhase}
              autoCycleEnabled={autoCycleEnabled}
              onCyclePhaseChange={handleCyclePhaseChange}
              cameraRigToken={cameraRigToken}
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
            graphicsTierId={graphicsTierId}
            autoTierNotice={autoTierNotice}
            onGraphicsTierChange={handleGraphicsTierChange}
            onSelectPlot={handleSelectPlot}
            onSetBuilding={handleSetBuilding}
            onResetOrbit={handleResetOrbit}
            cyclePhase={cyclePhase}
            autoCycleEnabled={autoCycleEnabled}
            onCyclePhaseChange={handleCyclePhaseChange}
            onAutoCycleChange={setAutoCycleEnabled}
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