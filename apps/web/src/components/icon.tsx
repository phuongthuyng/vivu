import { FILLED_ICONS, ICONS, type IconName } from "@vivu/design-tokens/icons";

/** Figma icon set (24×24, 2px stroke). Color follows `currentColor`, so Tailwind text-* classes tint it. */
export function Icon({ name, size = 20, className = "", strokeWidth = 2 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  const filled = FILLED_ICONS.includes(name);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className={`shrink-0 ${className}`}>
      {ICONS[name].map((d, i) => (
        <path key={i} d={d} {...(filled ? { fill: "currentColor" } : { stroke: "currentColor", strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" })} />
      ))}
    </svg>
  );
}
