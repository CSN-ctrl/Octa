import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { InstancedEmberfruit } from "@/components/world/surface/InstancedEmberfruit";
import { InstancedSilverStoneNodes } from "@/components/world/surface/InstancedSilverStoneNodes";
import { ThornbackWanderers } from "@/components/world/surface/ThornbackWanderers";
import { PathHaulerLoop } from "@/components/world/surface/PathHaulerLoop";

type SaraktBiomeCreaturesProps = {
  graphicsTierId: GraphicsTierId;
  trees: TreePlacement[];
};

export function SaraktBiomeCreatures({ graphicsTierId, trees }: SaraktBiomeCreaturesProps) {
  return (
    <group name="SaraktBiomeCreatures">
      <InstancedEmberfruit trees={trees} />
      <InstancedSilverStoneNodes graphicsTierId={graphicsTierId} />
      <ThornbackWanderers graphicsTierId={graphicsTierId} />
      {graphicsTierId === "high" ? <PathHaulerLoop /> : null}
    </group>
  );
}