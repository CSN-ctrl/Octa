import { useRef } from "react";

/** Latest cycle phase for R3F useFrame (avoids stale closures between React commits). */
export function useCyclePhaseRef(cyclePhase: number): { readonly current: number } {
  const ref = useRef(cyclePhase);
  ref.current = cyclePhase;
  return ref;
}