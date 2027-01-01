import { useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Texture } from "three";
import { buildSilverRoomPmremEnvironment } from "@/lib/world/procedural/pmrem-silver-room-environment";

const SilverRockEnvironmentContext = createContext<Texture | null>(null);

export function useSilverRockEnvironment(): Texture | null {
  return useContext(SilverRockEnvironmentContext);
}

type SilverRockEnvironmentProviderProps = {
  active: boolean;
  children: ReactNode;
};

export function SilverRockEnvironmentProvider({
  active,
  children,
}: SilverRockEnvironmentProviderProps) {
  const { gl } = useThree();
  const [envMap, setEnvMap] = useState<Texture | null>(null);

  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const tex = buildSilverRoomPmremEnvironment(gl);
    setEnvMap(tex);
  }, [active, gl]);

  return (
    <SilverRockEnvironmentContext.Provider value={envMap}>
      {children}
    </SilverRockEnvironmentContext.Provider>
  );
}