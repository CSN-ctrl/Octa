import { Button } from "@/components/ui/button";
import {
  CYCLE_HOURS,
  DAY_NIGHT_PRESETS,
  hourToCyclePhase,
  snapshotDayNight,
  cyclePhaseToHour,
} from "@/lib/planet-hud/day-night-cycle";

type DayNightHudControlsProps = {
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
  onAutoCycleChange: (enabled: boolean) => void;
};

export function DayNightHudControls({
  cyclePhase,
  autoCycleEnabled,
  onCyclePhaseChange,
  onAutoCycleChange,
}: DayNightHudControlsProps) {
  const cycleHour = cyclePhaseToHour(cyclePhase);
  const timeLabel = snapshotDayNight(cyclePhase);

  return (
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
          onChange={(e) => onCyclePhaseChange(hourToCyclePhase(Number(e.target.value)))}
        />
      </div>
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
  );
}