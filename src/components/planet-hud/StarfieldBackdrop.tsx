import { Stars } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

type StarfieldBackdropProps = {
  /** 0.2 = subtle day pinpoints, 1 = vivid night field */
  intensity?: number;
};

export function StarfieldBackdrop({ intensity = 1 }: StarfieldBackdropProps) {
  const { viewport } = useThree();
  const scale = Math.max(0.12, Math.min(1, intensity));
  const dprBoost = Math.min(viewport.dpr, 2) * 0.28;

  return (
    <Stars
      radius={48}
      depth={42}
      count={Math.round(3200 + scale * 4800)}
      factor={2.4 + scale * 3.6 + dprBoost}
      saturation={0.1 + scale * 0.12}
      fade={false}
      speed={0.12 + scale * 0.18}
    />
  );
}