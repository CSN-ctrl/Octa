import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { thornbackSpawnsForTier } from "@/lib/world/sarakt-biome-asset-placement";
import { ThornbackCritter } from "@/components/world/surface/ThornbackCritter";

type ThornbackWanderersProps = {
  graphicsTierId: GraphicsTierId;
};

export function ThornbackWanderers({ graphicsTierId }: ThornbackWanderersProps) {
  const spawns = thornbackSpawnsForTier(graphicsTierId);
  if (spawns.length === 0) return null;
  return (
    <group name="SaraktThornbacks">
      {spawns.map((s, i) => (
        <ThornbackCritter key={`thorn-${i}-${s.seed}`} spawn={s} />
      ))}
    </group>
  );
}