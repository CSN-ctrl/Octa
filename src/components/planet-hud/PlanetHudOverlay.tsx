import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERMIT_TIER_LABEL, PLOT_STATUS_LABEL } from "@/lib/planet-hud/display-copy";
import type { PlanetHudManifest, PlotBuildingsState, SamplePlotRecord, Wave1ModelId } from "@/lib/planet-hud/types";

type PlanetHudOverlayProps = {
  manifest: PlanetHudManifest;
  plots: SamplePlotRecord[];
  selectedPlotId: string | null;
  buildingState: PlotBuildingsState;
  webglAvailable: boolean;
  onSelectPlot: (plotId: string) => void;
  onSetBuilding: (plotId: string, buildingId: Wave1ModelId | null) => void;
  onResetOrbit: () => void;
  onFocusPlot: () => void;
};

const GLASS =
  "border border-[#282334]/80 bg-[#100e16]/75 backdrop-blur-xl shadow-[0_8px_40px_rgba(0,0,0,0.45)]";

export function PlanetHudOverlay({
  manifest,
  plots,
  selectedPlotId,
  buildingState,
  webglAvailable,
  onSelectPlot,
  onSetBuilding,
  onResetOrbit,
  onFocusPlot,
}: PlanetHudOverlayProps) {
  const selected = plots.find((p) => p.id === selectedPlotId) ?? plots[0] ?? null;
  const selectedBuilding = selected ? buildingState[selected.id] ?? null : null;
  const buildingLabel =
    selectedBuilding != null
      ? manifest.models.find((m) => m.id === selectedBuilding)?.label ?? selectedBuilding
      : "None placed";

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-3 sm:p-5">
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <Badge className="bg-[#7f47e1]/90 text-[#f2eef8] hover:bg-[#8a46d8]">
          Preview Mode · Sample Plots
        </Badge>
        {!webglAvailable ? (
          <span className="text-xs text-[#aa84eb]">WebGL unavailable — catalog preview only</span>
        ) : null}
      </div>

      <div className="mt-auto grid w-full gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
        <div className="pointer-events-auto hidden sm:block">
          <Button
            type="button"
            variant="secondary"
            className={`${GLASS} text-[#e8e3ee] hover:bg-[#29203c]`}
            onClick={onResetOrbit}
          >
            Reset Orbit / Overview
          </Button>
        </div>

        <div className={`pointer-events-auto max-h-[min(70vh,520px)] rounded-xl p-4 ${GLASS}`}>
          <h1 className="text-lg font-semibold tracking-tight text-[#f2eef8]">Sarakt Prime · Asset HUD</h1>
          <p className="mt-1 text-xs text-[#9087a1]">
            Local preview state only — no wallet or database writes.
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-medium text-[#aa84eb]" htmlFor="plot-select">
                Quick plot selector
              </label>
              <Select
                value={selectedPlotId ?? selected?.id}
                onValueChange={(id) => {
                  onSelectPlot(id);
                  onFocusPlot();
                }}
              >
                <SelectTrigger id="plot-select" className="mt-1 border-[#282334] bg-[#09080c]/60">
                  <SelectValue placeholder="Select plot" />
                </SelectTrigger>
                <SelectContent>
                  {plots.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.id} · {p.regionName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selected ? (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <div>
                  <dt className="text-[#9087a1]">Plot ID</dt>
                  <dd className="font-medium text-[#e8e3ee]">{selected.id}</dd>
                </div>
                <div>
                  <dt className="text-[#9087a1]">Region</dt>
                  <dd className="font-medium text-[#e8e3ee]">{selected.regionName}</dd>
                </div>
                <div>
                  <dt className="text-[#9087a1]">Status</dt>
                  <dd className="font-medium text-[#d0a2ea]">{PLOT_STATUS_LABEL[selected.status]}</dd>
                </div>
                <div>
                  <dt className="text-[#9087a1]">Permit tier</dt>
                  <dd className="font-medium text-[#d0a2ea]">
                    {PERMIT_TIER_LABEL[selected.permitTier]}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#9087a1]">Wave 1 structure</dt>
                  <dd className="font-medium text-[#e8e3ee]">{buildingLabel}</dd>
                </div>
              </dl>
            ) : null}

            <div>
              <p className="text-xs font-medium text-[#aa84eb]">Place / swap structure</p>
              <ScrollArea className="mt-2 h-36 pr-2">
                <div className="flex flex-col gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={selectedBuilding == null ? "default" : "outline"}
                    className="justify-start"
                    disabled={!selected}
                    onClick={() => selected && onSetBuilding(selected.id, null)}
                  >
                    Clear slot
                  </Button>
                  {manifest.models.map((m) => (
                    <Button
                      key={m.id}
                      type="button"
                      size="sm"
                      variant={selectedBuilding === m.id ? "default" : "outline"}
                      className="justify-start"
                      disabled={!selected}
                      onClick={() => selected && onSetBuilding(selected.id, m.id)}
                    >
                      {m.label}
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <Button
              type="button"
              className="w-full sm:hidden"
              variant="secondary"
              onClick={onResetOrbit}
            >
              Reset Orbit / Overview
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}