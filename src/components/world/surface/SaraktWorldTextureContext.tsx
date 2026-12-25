import { useThree } from "@react-three/fiber";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isOctaPrerender } from "@/lib/is-octa-prerender";
import {
  disposeSaraktWorldTextures,
  loadSaraktWorldTextures,
  type SaraktWorldTextureSet,
} from "@/lib/world/sarakt-world-texture-loader";

const SaraktWorldTextureContext = createContext<SaraktWorldTextureSet | null>(null);

export function useSaraktWorldTextures(): SaraktWorldTextureSet | null {
  return useContext(SaraktWorldTextureContext);
}

type SaraktWorldTextureProviderProps = {
  active: boolean;
  children: ReactNode;
};

export function SaraktWorldTextureProvider({ active, children }: SaraktWorldTextureProviderProps) {
  const { gl } = useThree();
  const [textures, setTextures] = useState<SaraktWorldTextureSet | null>(null);
  const texturesRef = useRef<SaraktWorldTextureSet | null>(null);

  useEffect(() => {
    texturesRef.current = textures;
  }, [textures]);

  useEffect(() => {
    if (!active || isOctaPrerender()) return;
    let cancelled = false;
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    loadSaraktWorldTextures(aniso)
      .then((set) => {
        if (!cancelled) setTextures(set);
      })
      .catch(() => {
        if (!cancelled) setTextures(null);
      });
    return () => {
      cancelled = true;
      disposeSaraktWorldTextures(texturesRef.current);
      texturesRef.current = null;
      setTextures(null);
    };
  }, [active, gl]);

  const value = useMemo(() => textures, [textures]);
  return (
    <SaraktWorldTextureContext.Provider value={value}>{children}</SaraktWorldTextureContext.Provider>
  );
}