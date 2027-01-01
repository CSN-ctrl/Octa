import { Suspense, useEffect } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { InstancedEmberfruit } from "@/components/world/surface/InstancedEmberfruit";
import { InstancedSilverStoneNodes } from "@/components/world/surface/InstancedSilverStoneNodes";
import { InstancedSilverStonePile } from "@/components/world/surface/InstancedSilverStonePile";
import { ThornbackWanderers } from "@/components/world/surface/ThornbackWanderers";
import { PathHaulerLoop } from "@/components/world/surface/PathHaulerLoop";
import { preloadSaraktBiomeGlbs } from "@/lib/world/sarakt-biome-glb";

type SaraktBiomeCreaturesProps = {
  graphicsTierId: GraphicsTierId;
  trees: TreePlacement[];
};

function SaraktBiomeCreaturesInner({ graphicsTierId, trees }: SaraktBiomeCreaturesProps) {
  return (
    <group name="SaraktBiomeCreatures">
      <InstancedEmberfruit trees={trees} />
      <InstancedSilverStoneNodes graphicsTierId={graphicsTierId} />
      <InstancedSilverStonePile graphicsTierId={graphicsTierId} />
      <ThornbackWanderers graphicsTierId={graphicsTierId} />
      {graphicsTierId === "high" ? <PathHaulerLoop /> : null}
    </group>
  );
}

export function SaraktBiomeCreatures(props: SaraktBiomeCreaturesProps) {
  useEffect(() => {
    preloadSaraktBiomeGlbs();
  }, []);

  return (
    <Suspense fallback={null}>
      <SaraktBiomeCreaturesInner {...props} />
    </Suspense>
  );
}