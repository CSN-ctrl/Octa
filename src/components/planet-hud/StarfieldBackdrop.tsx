import { Stars } from "@react-three/drei";

type StarfieldBackdropProps = {
  /** 0 = hidden in daylight, 1 = full night brilliance */
  intensity?: number;
};

export function StarfieldBackdrop({ intensity = 1 }: StarfieldBackdropProps) {
  const scale = Math.max(0, Math.min(1, intensity));
  if (scale < 0.02) return null;

  return (
    <Stars
        radius={42}
        depth={36}
        count={Math.round(1200 + scale * 4200)}
        factor={1.4 + scale * 2.4}
        saturation={0.12 + scale * 0.08}
        fade
        speed={0.2 + scale * 0.2}
      />
  );
}