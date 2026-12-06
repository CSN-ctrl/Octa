import type { MyPlotActivation } from "@/lib/plot-activation-api";

export const ATTACH_PLOT_NOT_HELD_NOTE = "not currently held by this wallet";

/** Only plots explicitly verified on-chain for this wallet may back a building/permit attach. */
export function isAttachPlotSelectable(plot: MyPlotActivation): boolean {
  return plot.ownershipVerified === true;
}