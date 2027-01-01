type GalaxyPlanetLabelProps = {
  variant: "active" | "locked";
  title: string;
  subtitle?: string;
  testId?: string;
};

const GLASS_PILL =
  "w-max max-w-[240px] rounded-xl border border-[#282334]/90 bg-[#100e16]/88 px-3 py-1.5 text-left text-[11px] leading-snug shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:max-w-[260px]";

export function GalaxyPlanetLabel({ variant, title, subtitle, testId }: GalaxyPlanetLabelProps) {
  const titleClass =
    variant === "active"
      ? "font-semibold text-[#e8e3ee]"
      : "font-semibold text-[#bbb3cc]";
  const subClass = "mt-0.5 text-[#9a92a8]";

  return (
    <div className={GLASS_PILL} data-testid={testId}>
      <p className={titleClass}>{title}</p>
      {subtitle ? <p className={subClass}>{subtitle}</p> : null}
    </div>
  );
}