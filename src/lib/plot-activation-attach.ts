import type { MyPlotActivation } from "@/lib/plot-activation-api";

export const ATTACH_PLOT_NOT_HELD_NOTE = "not currently held by this wallet";

/** Activated plots with `ownershipVerified === false` cannot back a building/permit attach. */
export function isAttachPlotSelectable(plot: MyPlotActivation): boolean {
  return plot.ownershipVerified !== false;
}