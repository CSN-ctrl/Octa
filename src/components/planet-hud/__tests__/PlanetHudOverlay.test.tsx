import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlanetHudOverlay } from "@/components/planet-hud/PlanetHudOverlay";
import { hourToCyclePhase } from "@/lib/planet-hud/day-night-cycle";
import type { PlanetHudManifest, SamplePlotRecord } from "@/lib/planet-hud/types";

const plots: SamplePlotRecord[] = [
  {
    id: "SP-001",
    regionName: "Northern Alpine Reach",
    latDeg: 10,
    lonDeg: 20,
    surfacePosition: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    status: "held-activated",
    permitTier: "freedman",
    buildingId: "yurt",
  },
  {
    id: "SP-002",
    regionName: "Violet Steppe",
    latDeg: 12,
    lonDeg: 25,
    surfacePosition: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    status: "held-unactivated",
    permitTier: "artisan",
    buildingId: "corral",
  },
  {
    id: "SP-003",
    regionName: "Chaos Coast Shelf",
    latDeg: 8,
    lonDeg: 30,
    surfacePosition: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    status: "available",
    permitTier: "bagatur",
    buildingId: null,
  },
];

const manifest = {
  version: "1.6.0",
  models: [
    { id: "yurt", label: "Felt Yurt", file: "models/yurt.glb" },
    { id: "corral", label: "Horse Corral", file: "models/corral.glb" },
  ],
} as PlanetHudManifest;

const buildingState = { "SP-001": "yurt" as const, "SP-002": "corral" as const, "SP-003": null };

function renderOverlay(
  selectedPlotId: string,
  onSelectPlot = vi.fn(),
  dayNightOverrides: Partial<{
    cyclePhase: number;
    autoCycleEnabled: boolean;
    onCyclePhaseChange: (p: number) => void;
    onAutoCycleChange: (e: boolean) => void;
  }> = {},
) {
  const onCyclePhaseChange = dayNightOverrides.onCyclePhaseChange ?? vi.fn();
  return render(
    <PlanetHudOverlay
      manifest={manifest}
      plots={plots}
      selectedPlotId={selectedPlotId}
      buildingState={buildingState}
      webglAvailable
      graphicsTierId="medium"
      autoTierNotice={false}
      onGraphicsTierChange={vi.fn()}
      onSelectPlot={onSelectPlot}
      onSetBuilding={vi.fn()}
      onResetOrbit={vi.fn()}
      cyclePhase={dayNightOverrides.cyclePhase ?? hourToCyclePhase(14)}
      autoCycleEnabled={dayNightOverrides.autoCycleEnabled ?? true}
      onCyclePhaseChange={onCyclePhaseChange}
      onAutoCycleChange={dayNightOverrides.onAutoCycleChange ?? vi.fn()}
    />,
  );
}

describe("PlanetHudOverlay plot selector", () => {
  it("renders SP-002 and SP-003 HUD fields when selectedPlotId changes", () => {
    const { rerender } = renderOverlay("SP-001");
    expect(screen.getByTestId("hud-plot-id")).toHaveTextContent("SP-001");
    expect(screen.getByTestId("hud-plot-region")).toHaveTextContent("Northern Alpine Reach");

    rerender(
      <PlanetHudOverlay
        manifest={manifest}
        plots={plots}
        selectedPlotId="SP-002"
        buildingState={buildingState}
        webglAvailable
        graphicsTierId="medium"
        autoTierNotice={false}
        onGraphicsTierChange={vi.fn()}
        onSelectPlot={vi.fn()}
        onSetBuilding={vi.fn()}
        onResetOrbit={vi.fn()}
        cyclePhase={hourToCyclePhase(14)}
        autoCycleEnabled={true}
        onCyclePhaseChange={vi.fn()}
        onAutoCycleChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("hud-plot-id")).toHaveTextContent("SP-002");
    expect(screen.getByTestId("hud-plot-region")).toHaveTextContent("Violet Steppe");

    rerender(
      <PlanetHudOverlay
        manifest={manifest}
        plots={plots}
        selectedPlotId="SP-003"
        buildingState={buildingState}
        webglAvailable
        graphicsTierId="medium"
        autoTierNotice={false}
        onGraphicsTierChange={vi.fn()}
        onSelectPlot={vi.fn()}
        onSetBuilding={vi.fn()}
        onResetOrbit={vi.fn()}
        cyclePhase={hourToCyclePhase(14)}
        autoCycleEnabled={true}
        onCyclePhaseChange={vi.fn()}
        onAutoCycleChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("hud-plot-id")).toHaveTextContent("SP-003");
    expect(screen.getByTestId("hud-plot-region")).toHaveTextContent("Chaos Coast Shelf");
  });

  it("exposes Low / Medium / High graphics tier selector", async () => {
    const onGraphicsTierChange = vi.fn();
    render(
      <PlanetHudOverlay
        manifest={manifest}
        plots={plots}
        selectedPlotId="SP-001"
        buildingState={buildingState}
        webglAvailable
        graphicsTierId="medium"
        autoTierNotice={false}
        onGraphicsTierChange={onGraphicsTierChange}
        onSelectPlot={vi.fn()}
        onSetBuilding={vi.fn()}
        onResetOrbit={vi.fn()}
        cyclePhase={hourToCyclePhase(14)}
        autoCycleEnabled={true}
        onCyclePhaseChange={vi.fn()}
        onAutoCycleChange={vi.fn()}
      />,
    );
    expect(screen.getByTestId("graphics-tier-badge")).toHaveTextContent("Medium");
    const user = userEvent.setup();
    await user.click(screen.getByTestId("graphics-tier-select"));
    const high = await screen.findByRole("option", { name: "High" });
    await user.click(high);
    expect(onGraphicsTierChange).toHaveBeenCalledWith("high");
  });
});

describe("PlanetHudOverlay day / night", () => {
  it("renders cycle HUD and preset buttons", async () => {
    const onCyclePhaseChange = vi.fn();
    renderOverlay("SP-001", vi.fn(), { onCyclePhaseChange });
    expect(screen.getByTestId("day-night-hud")).toBeInTheDocument();
    expect(screen.getByTestId("asset-hud-scroll")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByTestId("day-night-preset-night"));
    expect(onCyclePhaseChange).toHaveBeenCalled();
    await user.click(screen.getByTestId("day-night-auto-toggle"));
  });

  it("updates phase when time slider moves", () => {
    const onCyclePhaseChange = vi.fn();
    renderOverlay("SP-001", vi.fn(), { onCyclePhaseChange, cyclePhase: 0 });
    const slider = screen.getByTestId("day-night-hour-slider");
    fireEvent.change(slider, { target: { value: "3" } });
    expect(onCyclePhaseChange).toHaveBeenCalledWith(3 / 24);
  });
});