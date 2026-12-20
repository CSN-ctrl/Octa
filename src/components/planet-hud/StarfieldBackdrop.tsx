import { Stars } from "@react-three/drei";

export function StarfieldBackdrop() {
  return (
    <Stars
      radius={42}
      depth={36}
      count={4800}
      factor={3.2}
      saturation={0.15}
      fade
      speed={0.35}
    />
  );
}