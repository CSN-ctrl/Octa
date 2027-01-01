import { Suspense, useEffect } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { ForbiddenTechniqueAltar } from "@/components/world/surface/ForbiddenTechniqueAltar";
import { InstancedDuskplum } from "@/components/world/surface/InstancedDuskplum";
import { InstancedEmberfruit } from "@/components/world/surface/InstancedEmberfruit";
import { InstancedSilverStoneNodes } from "@/components/world/surface/InstancedSilverStoneNodes";
import { InstancedSilverStonePile } from "@/components/world/surface/InstancedSilverStonePile";
import { InstancedWhiteTrunkLogs } from "@/components/world/surface/InstancedWhiteTrunkLogs";
import { PackBeastPathWalker } from "@/components/world/surface/PackBeastPathWalker";
import { SaraktHousePlot } from "@/components/world/surface/SaraktHousePlot";
import { ThornbackWanderers } from "@/components/world/surface/ThornbackWanderers";
import { preloadSaraktBiomeGlbs } from "@/lib/world/sarakt-biome-glb";

type SaraktBiomeCreaturesProps = {
  graphicsTierId: GraphicsTierId;
  trees: TreePlacement[];
};

function SaraktBiomeCreaturesInner({ graphicsTierId, trees }: SaraktBiomeCreaturesProps) {
  return (
    <group name="SaraktBiomeCreatures">
      <InstancedEmberfruit trees={trees} />
      <InstancedDuskplum trees={trees} graphicsTierId={graphicsTierId} />
      <InstancedWhiteTrunkLogs graphicsTierId={graphicsTierId} />
      <SaraktHousePlot graphicsTierId={graphicsTierId} />
      <ForbiddenTechniqueAltar graphicsTierId={graphicsTierId} />
      <InstancedSilverStoneNodes graphicsTierId={graphicsTierId} />
      <InstancedSilverStonePile graphicsTierId={graphicsTierId} />
      <PackBeastPathWalker graphicsTierId={graphicsTierId} />
      <ThornbackWanderers graphicsTierId={graphicsTierId} />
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