import { useILOStats } from "@/hooks/useILOStats";
import { cn } from "@/lib/utils";

type IloParticipantSlotsCounterProps = {
  className?: string;
  /** When true, show "remaining / total participant slots" copy. */
  showLabel?: boolean;
  size?: "sm" | "md";
};

/**
 * Single source of truth for Genesis participant slot counts (ilo_stats / get_ilo_stats RPC).
 * Intentionally not animated — matches /ilo progress without misleading countdown animations.
 */
export function IloParticipantSlotsCounter({
  className,
  showLabel = true,
  size = "md",
}: IloParticipantSlotsCounterProps) {
  const { stats } = useILOStats();
  const remaining = stats.spotsRemaining;
  const total = stats.totalSpots;

  const numberClass =
    size === "sm"
      ? "text-lg font-bold tabular-nums"
      : "text-2xl font-bold tabular-nums bg-gradient-cosmic bg-clip-text text-transparent";

  return (
    <div className={cn("flex items-center gap-2 flex-wrap justify-center", className)}>
      <span className={numberClass}>{remaining.toLocaleString()}</span>
      <span className="text-sm text-muted-foreground">/</span>
      <span className="text-sm text-muted-foreground tabular-nums">{total.toLocaleString()}</span>
      {showLabel ? (
        <span className="text-xs sm:text-sm text-muted-foreground font-medium">participant slots</span>
      ) : null}
    </div>
  );
}