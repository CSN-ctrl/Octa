import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Volume2, VolumeX, Rocket, ChevronDown } from "lucide-react";
import {
  cyclePhaseToHour,
  hourToCyclePhase,
  nightBlend,
  phaseLabel,
  DAY_NIGHT_PRESETS,
} from "@/lib/planet-hud/day-night-cycle";
import { GRAPHICS_TIER_LABEL } from "@/lib/planet-hud/graphics-tier";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { WorldViewMode } from "@/lib/world/world-view-mode";
import { WORLD_VIEW_MODES } from "@/lib/world/world-view-mode";
import { DayNightHudControls } from "@/components/world/DayNightHudControls";
import { WORLD_HUD_PANEL_MAX_H, WORLD_HUD_ROOT_CLASS } from "@/lib/world/world-hud-layout";

const GLASS =
  "border border-[#282334]/80 bg-[#100e16]/75 backdrop-blur-xl shadow-[0_8px_40px_rgba(0,0,0,0.45)]";

type WorldHudChromeProps = {
  viewMode: WorldViewMode;
  onViewModeChange: (mode: WorldViewMode) => void;
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
  onAutoCycleChange: (enabled: boolean) => void;
  audioMuted: boolean;
  onToggleAudio: () => void;
  onLaunchSpaceflight: () => void;
  showDayNightPanel?: boolean;
  graphicsTierId?: GraphicsTierId;
  autoTierNotice?: boolean;
  onGraphicsTierChange?: (tier: GraphicsTierId) => void;
};

export function WorldHudChrome({
  viewMode,
  onViewModeChange,
  cyclePhase,
  autoCycleEnabled,
  onCyclePhaseChange,
  onAutoCycleChange,
  audioMuted,
  onToggleAudio,
  onLaunchSpaceflight,
  showDayNightPanel = true,
  graphicsTierId,
  autoTierNotice = false,
  onGraphicsTierChange,
}: WorldHudChromeProps) {
  const cycleHour = cyclePhaseToHour(cyclePhase);
  const phase = phaseLabel(cyclePhase);
  const [hudPanelExpanded, setHudPanelExpanded] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 640px)").matches === false : true,
  );
  const [isNarrowViewport, setIsNarrowViewport] = useState(false);
  const [mobileHudFaded, setMobileHudFaded] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!isNarrowViewport || reducedMotion) {
      setMobileHudFaded(false);
      return;
    }
    let timer = window.setTimeout(() => setMobileHudFaded(true), 3600);
    const showHud = () => {
      setMobileHudFaded(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMobileHudFaded(true), 3600);
    };
    window.addEventListener("pointerdown", showHud, { passive: true });
    window.addEventListener("touchstart", showHud, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", showHud);
      window.removeEventListener("touchstart", showHud);
    };
  }, [isNarrowViewport, reducedMotion]);

  useEffect(() => {
    if (isNarrowViewport && mobileHudFaded) {
      setHudPanelExpanded(false);
    }
  }, [isNarrowViewport, mobileHudFaded]);

  const mobileFadeActive = isNarrowViewport && mobileHudFaded && !reducedMotion;
  const fadeChrome = reducedMotion
    ? "opacity-100"
    : mobileFadeActive
      ? "pointer-events-none invisible opacity-0 transition-opacity duration-500"
      : "opacity-100 transition-opacity duration-300";

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = () => {
      setIsNarrowViewport(mq.matches);
      if (mq.matches) setHudPanelExpanded(false);
    };
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (isNarrowViewport) {
      setHudPanelExpanded(false);
    } else if (viewMode !== "galaxy") {
      setHudPanelExpanded(true);
    }
  }, [viewMode, isNarrowViewport]);

  const hudPanelCompact =
    isNarrowViewport && !hudPanelExpanded && (viewMode === "galaxy" || viewMode === "surface");

  return (
    <div
      className={`${WORLD_HUD_ROOT_CLASS} pointer-events-none`}
      data-testid="world-hud-root"
      data-mobile-hud-faded={mobileFadeActive ? "true" : "false"}
    >
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <div className={`flex flex-wrap items-center gap-2 ${fadeChrome}`} data-testid="world-hud-fade-chrome">
          <Badge className="bg-[#7f47e1]/90 text-[#f2eef8] hover:bg-[#8a46d8]">
            Open preview · Sarakt Prime
          </Badge>
          <Badge
            variant="outline"
            className="border-[#282334] bg-[#100e16]/80 text-[#d0a2ea]"
            data-testid="day-night-phase-badge"
            data-night-blend={nightBlend(cyclePhase).toFixed(3)}
          >
            {phase} · {cycleHour.toFixed(1)}h
          </Badge>
          {graphicsTierId ? (
            <Badge
              variant="outline"
              className="border-[#282334] bg-[#100e16]/80 text-[#d0a2ea]"
              data-testid="graphics-tier-badge"
            >
              Graphics · {GRAPHICS_TIER_LABEL[graphicsTierId]}
              {autoTierNotice ? " (auto)" : ""}
            </Badge>
          ) : null}
          <WorldViewModeTabs viewMode={viewMode} onViewModeChange={onViewModeChange} />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={`${GLASS} min-h-11 gap-1.5 text-[#e8e3ee]`}
          data-testid="ambient-audio-toggle"
          onClick={onToggleAudio}
        >
          {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          Audio {audioMuted ? "off" : "on"}
        </Button>
        <Button
          type="button"
          size="sm"
          className="min-h-11 gap-1.5 bg-[#6d2cdd] hover:bg-[#7f47e1]"
          data-testid="launch-off-planet-btn"
          onClick={onLaunchSpaceflight}
        >
          <Rocket className="h-4 w-4" aria-hidden />
          Launch / Fly Off-Planet
        </Button>
      </div>

      {showDayNightPanel && viewMode !== "orbital" ? (
        <div
          className={`pointer-events-auto mt-auto w-full sm:ml-auto sm:max-w-[360px] ${hudPanelCompact ? "max-h-[2.75rem]" : WORLD_HUD_PANEL_MAX_H} overflow-hidden rounded-xl p-3 ${GLASS} ${hudPanelCompact ? "" : fadeChrome}`}
          data-testid="world-surface-galaxy-hud-panel"
        >
          {hudPanelCompact ? (
            <div className="pointer-events-auto flex w-full flex-wrap items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="min-h-11 min-w-[5.5rem] flex-1 text-xs text-[#d0a2ea]"
                data-testid="world-hud-panel-expand"
                onClick={() => setHudPanelExpanded(true)}
              >
                Controls
              </Button>
              <div className={`flex gap-1 ${fadeChrome}`}>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  data-testid="world-hud-compact-day"
                  onClick={() => onCyclePhaseChange(hourToCyclePhase(DAY_NIGHT_PRESETS.day))}
                >
                  Day
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  data-testid="world-hud-compact-night"
                  onClick={() => onCyclePhaseChange(hourToCyclePhase(DAY_NIGHT_PRESETS.night))}
                >
                  Night
                </Button>
              </div>
            </div>
          ) : null}
          <div
            className={`pointer-events-auto min-h-0 overflow-y-auto overscroll-contain ${hudPanelCompact ? "hidden" : ""}`}
            data-testid="asset-hud-scroll"
          >
            {isNarrowViewport && hudPanelExpanded ? (
              <div className="mb-2 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 text-xs text-[#d0a2ea]"
                  data-testid="world-hud-panel-collapse"
                  onClick={() => setHudPanelExpanded(false)}
                >
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                  Collapse
                </Button>
              </div>
            ) : null}
            <DayNightHudControls
              cyclePhase={cyclePhase}
              autoCycleEnabled={autoCycleEnabled}
              onCyclePhaseChange={onCyclePhaseChange}
              onAutoCycleChange={onAutoCycleChange}
            />
            {graphicsTierId && onGraphicsTierChange ? (
              <div className="mt-3">
                <p className="text-xs font-medium text-[#aa84eb]">Graphics quality</p>
                <div className="mt-1.5 flex gap-1">
                  {(["low", "medium", "high"] as const).map((tier) => (
                    <Button
                      key={tier}
                      type="button"
                      size="sm"
                      variant={graphicsTierId === tier ? "default" : "outline"}
                      className="h-7 flex-1 capitalize"
                      data-testid={`world-graphics-tier-${tier}`}
                      onClick={() => onGraphicsTierChange(tier)}
                    >
                      {GRAPHICS_TIER_LABEL[tier]}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
            <p className="mt-2 text-[10px] text-[#9087a1]">
              Surface & Galaxy: WASD move · drag to look. Orbital HUD keeps plot zoom controls.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function WorldViewModeTabs({
  viewMode,
  onViewModeChange,
}: {
  viewMode: WorldViewMode;
  onViewModeChange: (mode: WorldViewMode) => void;
}) {
  return (
    <div
      className="flex flex-wrap gap-1 rounded-lg border border-[#282334]/80 bg-[#100e16]/80 p-1"
      role="tablist"
      aria-label="World view mode"
      data-testid="world-view-mode-tabs"
    >
      {WORLD_VIEW_MODES.map((m) => (
        <Button
          key={m.id}
          type="button"
          size="sm"
          variant={viewMode === m.id ? "default" : "ghost"}
          className="h-8 text-xs"
          role="tab"
          aria-selected={viewMode === m.id}
          data-testid={`world-view-tab-${m.id}`}
          onClick={() => onViewModeChange(m.id)}
        >
          {m.label}
        </Button>
      ))}
    </div>
  );
}