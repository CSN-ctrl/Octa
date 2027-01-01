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
  disposeSaraktWorldV3Textures,
  loadSaraktWorldV3Textures,
  type SaraktWorldTextureSetCompat,
} from "@/lib/world/sarakt-world-v3-texture-loader";

const SaraktWorldTextureContext = createContext<SaraktWorldTextureSetCompat | null>(null);

export function useSaraktWorldTextures(): SaraktWorldTextureSetCompat | null {
  return useContext(SaraktWorldTextureContext);
}

type SaraktWorldTextureProviderProps = {
  active: boolean;
  children: ReactNode;
};

export function SaraktWorldTextureProvider({ active, children }: SaraktWorldTextureProviderProps) {
  const { gl } = useThree();
  const [textures, setTextures] = useState<SaraktWorldTextureSetCompat | null>(null);
  const texturesRef = useRef<SaraktWorldTextureSetCompat | null>(null);

  useEffect(() => {
    texturesRef.current = textures;
  }, [textures]);

  useEffect(() => {
    if (!active || isOctaPrerender()) return;
    let cancelled = false;
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    loadSaraktWorldV3Textures(aniso)
      .then((set) => {
        if (!cancelled) setTextures(set);
      })
      .catch(() => {
        if (!cancelled) setTextures(null);
      });
    return () => {
      cancelled = true;
      disposeSaraktWorldV3Textures(texturesRef.current);
      texturesRef.current = null;
      setTextures(null);
    };
  }, [active, gl]);

  const value = useMemo(() => textures, [textures]);
  return (
    <SaraktWorldTextureContext.Provider value={value}>{children}</SaraktWorldTextureContext.Provider>
  );
}