import type { PlotBuildingsState, SamplePlotRecord, Wave1ModelId } from "@/lib/planet-hud/types";

export function initialBuildingStateFromPlots(plots: SamplePlotRecord[]): PlotBuildingsState {
  const state: PlotBuildingsState = {};
  for (const plot of plots) {
    state[plot.id] = plot.buildingId;
  }
  return state;
}

export function setPlotBuilding(
  state: PlotBuildingsState,
  plotId: string,
  buildingId: Wave1ModelId | null,
): PlotBuildingsState {
  return { ...state, [plotId]: buildingId };
}

export function getPlotBuilding(state: PlotBuildingsState, plotId: string): Wave1ModelId | null {
  return state[plotId] ?? null;
}