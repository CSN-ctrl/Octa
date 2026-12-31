import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  readSaraktHorizonDebugHidden,
  SARAKT_HORIZON_DEBUG_EVENT,
  type SaraktHorizonDebugLayer,
} from "@/lib/world/sarakt-surface-horizon-debug";

const SaraktHorizonDebugContext = createContext<Set<SaraktHorizonDebugLayer>>(
  new Set(),
);

export function SaraktSurfaceHorizonDebugProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(() => readSaraktHorizonDebugHidden());

  useEffect(() => {
    const sync = () => setHidden(readSaraktHorizonDebugHidden());
    sync();
    window.addEventListener(SARAKT_HORIZON_DEBUG_EVENT, sync);
    return () => window.removeEventListener(SARAKT_HORIZON_DEBUG_EVENT, sync);
  }, []);

  return (
    <SaraktHorizonDebugContext.Provider value={hidden}>{children}</SaraktHorizonDebugContext.Provider>
  );
}

export function useSaraktHorizonDebugHidden(): Set<SaraktHorizonDebugLayer> {
  return useContext(SaraktHorizonDebugContext);
}

export function useSaraktHorizonLayerVisible(layer: SaraktHorizonDebugLayer): boolean {
  const hidden = useSaraktHorizonDebugHidden();
  return !hidden.has(layer);
}