import { useEffect, useState } from "react";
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
import { ChevronDown, ChevronUp } from "lucide-react";
import { PERMIT_TIER_LABEL, PLOT_STATUS_LABEL } from "@/lib/planet-hud/display-copy";
import {
  CYCLE_HOURS,
  DAY_NIGHT_PRESETS,
  cyclePhaseToHour,
  hourToCyclePhase,
  phaseLabel,
  snapshotDayNight,
} from "@/lib/planet-hud/day-night-cycle";
import { GRAPHICS_TIER_LABEL } from "@/lib/planet-hud/graphics-tier";
import type {
  GraphicsTierId,
  PlanetHudManifest,
  PlotBuildingsState,
  SamplePlotRecord,
  Wave1ModelId,
} from "@/lib/planet-hud/types";
import {
  WORLD_HUD_PANEL_MAX_H,
  WORLD_HUD_ROOT_DEFAULT_CLASS,
  WORLD_HUD_ROOT_NAV_CLASS,
} from "@/lib/world/world-hud-layout";

type PlanetHudOverlayProps = {
  manifest: PlanetHudManifest;
  plots: SamplePlotRecord[];
  selectedPlotId: string | null;
  buildingState: PlotBuildingsState;
  webglAvailable: boolean;
  graphicsTierId: GraphicsTierId;
  autoTierNotice: boolean;
  onGraphicsTierChange: (tier: GraphicsTierId) => void;
  onSelectPlot: (plotId: string) => void;
  onSetBuilding: (plotId: string, buildingId: Wave1ModelId | null) => void;
  onResetOrbit: () => void;
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
  onAutoCycleChange: (enabled: boolean) => void;
  /** When world chrome owns top badges / mode tabs */
  suppressTopBadges?: boolean;
};

const GLASS =
  "border border-[#282334]/80 bg-[#100e16]/75 backdrop-blur-xl shadow-[0_8px_40px_rgba(0,0,0,0.45)]";

export function PlanetHudOverlay({
  manifest,
  plots,
  selectedPlotId,
  buildingState,
  webglAvailable,
  graphicsTierId,
  autoTierNotice,
  onGraphicsTierChange,
  onSelectPlot,
  onSetBuilding,
  onResetOrbit,
  cyclePhase,
  autoCycleEnabled,
  onCyclePhaseChange,
  onAutoCycleChange,
  suppressTopBadges = false,
}: PlanetHudOverlayProps) {
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setPanelOpen(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const selected =
    (selectedPlotId ? plots.find((p) => p.id === selectedPlotId) : null) ?? plots[0] ?? null;
  const comboboxValue = selectedPlotId ?? selected?.id ?? "";

  const selectedBuilding = selected ? buildingState[selected.id] ?? null : null;
  const buildingLabel =
    selectedBuilding != null
      ? manifest.models.find((m) => m.id === selectedBuilding)?.label ?? selectedBuilding
      : "None placed";

  const cycleHour = cyclePhaseToHour(cyclePhase);
  const timeLabel = snapshotDayNight(cyclePhase);
  const phase = phaseLabel(cyclePhase);

  return (
    <div
      className={
        suppressTopBadges
          ? WORLD_HUD_ROOT_NAV_CLASS.replace("z-20", "z-10")
          : WORLD_HUD_ROOT_DEFAULT_CLASS
      }
    >
      {suppressTopBadges ? null : (
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <Badge className="bg-[#7f47e1]/90 text-[#f2eef8] hover:bg-[#8a46d8]">
            Open preview · Sample plots
          </Badge>
          <Badge
            variant="outline"
            className="border-[#282334] bg-[#100e16]/80 text-[#d0a2ea]"
            data-testid="day-night-phase-badge"
          >
            {phase} · {cycleHour.toFixed(1)}h
          </Badge>
          <Badge
            variant="outline"
            className="border-[#282334] bg-[#100e16]/80 text-[#d0a2ea]"
            data-testid="graphics-tier-badge"
          >
            Graphics · {GRAPHICS_TIER_LABEL[graphicsTierId]}
            {autoTierNotice ? " (auto)" : ""}
          </Badge>
          {!webglAvailable ? (
            <span className="text-xs text-[#aa84eb]">WebGL unavailable — catalog preview only</span>
          ) : null}
        </div>
      )}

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

        {!panelOpen ? (
          <button
            type="button"
            className={`pointer-events-auto flex w-full items-center justify-between rounded-xl px-4 py-3 text-left sm:max-w-md sm:justify-self-end ${GLASS}`}
            onClick={() => setPanelOpen(true)}
            aria-expanded={false}
            data-testid="hud-collapse-bar"
          >
            <span className="text-sm font-medium text-[#e8e3ee]">
              {selected ? `${selected.id} · ${selected.regionName}` : "Asset HUD"}
            </span>
            <span className="flex items-center gap-1 text-xs text-[#aa84eb]">
              Expand <ChevronUp className="h-4 w-4" aria-hidden />
            </span>
          </button>
        ) : (
          <div
            className={`pointer-events-auto flex min-h-0 ${WORLD_HUD_PANEL_MAX_H} flex-col overflow-hidden rounded-xl p-3 sm:justify-self-end sm:p-3.5 lg:max-w-[360px] ${GLASS}`}
            data-testid="asset-hud-panel"
          >
            <div className="flex shrink-0 items-start justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-[#f2eef8]">
                  Sarakt Prime · Asset HUD
                </h1>
                <p className="mt-1 text-xs text-[#9087a1]">
                  Local preview state only — no wallet or database writes.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="shrink-0 text-[#aa84eb] hover:bg-[#29203c] hover:text-[#e8e3ee]"
                onClick={() => setPanelOpen(false)}
                aria-expanded={true}
                data-testid="hud-collapse-toggle"
              >
                <span className="sr-only">Collapse panel</span>
                <ChevronDown className="h-4 w-4" aria-hidden />
              </Button>
            </div>

            <div
              className="mt-3 min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain pr-0.5"
              data-testid="asset-hud-scroll"
            >
              <div
                className="rounded-lg border border-[#282334]/80 bg-[#09080c]/50 p-3"
                data-testid="day-night-hud"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#aa84eb]">Day / night</p>
                  <Button
                    type="button"
                    size="sm"
                    variant={autoCycleEnabled ? "default" : "outline"}
                    className="h-7 text-xs"
                    data-testid="day-night-auto-toggle"
                    onClick={() => onAutoCycleChange(!autoCycleEnabled)}
                  >
                    Auto cycle {autoCycleEnabled ? "on" : "off"}
                  </Button>
                </div>
                <StreamingTimeSlider
                  cycleHour={cycleHour}
                  onHourChange={(h) => onCyclePhaseChange(hourToCyclePhase(h))}
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(
                    [
                      ["day", DAY_NIGHT_PRESETS.day],
                      ["dusk", DAY_NIGHT_PRESETS.dusk],
                      ["night", DAY_NIGHT_PRESETS.night],
                    ] as const
                  ).map(([key, h]) => (
                    <Button
                      key={key}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 flex-1 capitalize"
                      data-testid={`day-night-preset-${key}`}
                      onClick={() => onCyclePhaseChange(hourToCyclePhase(h))}
                    >
                      {key}
                    </Button>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-[#9087a1]">
                  Crimson flora glow {timeLabel.floraEmissive.toFixed(2)} · cities{" "}
                  {timeLabel.cityEmissive.toFixed(2)}
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-[#aa84eb]" htmlFor="graphics-tier-select">
                  Graphics quality
                </label>
                <Select
                  value={graphicsTierId}
                  onValueChange={(v) => onGraphicsTierChange(v as GraphicsTierId)}
                >
                  <SelectTrigger
                    id="graphics-tier-select"
                    data-testid="graphics-tier-select"
                    className="mt-1 border-[#282334] bg-[#09080c]/60"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["low", "medium", "high"] as GraphicsTierId[]).map((tier) => (
                      <SelectItem key={tier} value={tier}>
                        {GRAPHICS_TIER_LABEL[tier]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-[#aa84eb]" htmlFor="plot-select">
                  Quick plot selector
                </label>
                <Select value={comboboxValue} onValueChange={onSelectPlot}>
                  <SelectTrigger
                    id="plot-select"
                    data-testid="plot-select-trigger"
                    className="mt-1 border-[#282334] bg-[#09080c]/60"
                  >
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
                    <dd className="font-medium text-[#e8e3ee]" data-testid="hud-plot-id">
                      {selected.id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9087a1]">Region</dt>
                    <dd className="font-medium text-[#e8e3ee]" data-testid="hud-plot-region">
                      {selected.regionName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9087a1]">Status</dt>
                    <dd className="font-medium text-[#d0a2ea]" data-testid="hud-plot-status">
                      {PLOT_STATUS_LABEL[selected.status]}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9087a1]">Permit tier</dt>
                    <dd className="font-medium text-[#d0a2ea]" data-testid="hud-plot-permit">
                      {PERMIT_TIER_LABEL[selected.permitTier]}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#9087a1]">Wave 1 structure</dt>
                    <dd className="font-medium text-[#e8e3ee]" data-testid="hud-plot-building">
                      {buildingLabel}
                    </dd>
                  </div>
                </dl>
              ) : null}

              <div>
                <p className="text-xs font-medium text-[#aa84eb]">Place / swap structure</p>
                <ScrollArea className="mt-1.5 max-h-[min(9rem,22vh)] pr-2">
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
        )}
      </div>
    </div>
  );
}

function StreamingTimeSlider({
  cycleHour,
  onHourChange,
}: {
  cycleHour: number;
  onHourChange: (hour: number) => void;
}) {
  return (
    <div className="mt-2">
      <label className="sr-only" htmlFor="day-night-hour-slider">
        Time of day
      </label>
      <input
        id="day-night-hour-slider"
        type="range"
        min={0}
        max={CYCLE_HOURS}
        step={0.1}
        value={cycleHour}
        data-testid="day-night-hour-slider"
        className="h-2 w-full cursor-pointer accent-[#8a46d8]"
        onChange={(e) => onHourChange(Number(e.target.value))}
      />
    </div>
  );
}