type GalaxyPlanetLabelProps = {
  variant: "active" | "locked";
  title: string;
  subtitle?: string;
  testId?: string;
};

const GLASS_PILL =
  "inline-block min-w-[210px] max-w-[min(320px,86vw)] whitespace-normal rounded-xl border border-[#282334]/90 bg-[#100e16]/88 px-3 py-2 text-left shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md";

export function GalaxyPlanetLabel({ variant, title, subtitle, testId }: GalaxyPlanetLabelProps) {
  const titleClass =
    variant === "active"
      ? "text-sm font-semibold leading-snug text-[#e8e3ee]"
      : "text-xs font-semibold leading-snug text-[#bbb3cc]";
  const subClass = "mt-0.5 text-xs leading-snug text-[#d0a2ea]";

  return (
    <div className={GLASS_PILL} data-testid={testId}>
      <p className={titleClass}>{title}</p>
      {subtitle ? <p className={subClass}>{subtitle}</p> : null}
    </div>
  );
}