import { useEffect } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { thornbackSpawnsForTier } from "@/lib/world/sarakt-biome-asset-placement";
import { isSaraktThornbackSurfaceEnabled } from "@/lib/world/sarakt-biome-asset-manifest";
import { ThornbackCritter } from "@/components/world/surface/ThornbackCritter";

type ThornbackWanderersProps = {
  graphicsTierId: GraphicsTierId;
};

export function ThornbackWanderers({ graphicsTierId }: ThornbackWanderersProps) {
  const enabled = isSaraktThornbackSurfaceEnabled(); // default on (CEO); VITE_SARAKT_SURFACE_THORNBACK=false hides
  const spawns = enabled ? thornbackSpawnsForTier(graphicsTierId) : [];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      __SARAKT_THORNBACKS__?: () => {
        tier: GraphicsTierId;
        enabled: boolean;
        count: number;
        spawns: unknown[];
      };
    };
    w.__SARAKT_THORNBACKS__ = () => ({
      tier: graphicsTierId,
      enabled,
      count: spawns.length,
      spawns: spawns.map((s) => ({ x: s.x, z: s.z, yaw: s.yaw, seed: s.seed })),
    });
    return () => {
      delete w.__SARAKT_THORNBACKS__;
    };
  }, [graphicsTierId, spawns, enabled]);

  if (!enabled || spawns.length === 0) return null;
  return (
    <group name="SaraktThornbacks">
      {spawns.map((s, i) => (
        <ThornbackCritter key={`thorn-${i}-${s.seed}`} spawn={s} />
      ))}
    </group>
  );
}