import { SCENE_FOR } from "@vivu/design-tokens/icons";

/** Illustrations exported from the Figma "Image" component (one per destination); partners' photos replace them later. */
export function Cover({ scene, label, className = "", priority }: { scene?: string | null; label?: string; className?: string; priority?: boolean }) {
  const file = SCENE_FOR[scene ?? ""] ?? "hotel-room";
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static, tiny WebP illustrations; no optimisation needed
    <img
      src={`/scenes/${file}.webp`}
      alt={label ?? ""}
      loading={priority ? "eager" : "lazy"}
      className={`block h-full w-full object-cover ${className.includes("absolute") ? "" : "relative"} ${className}`}
    />
  );
}
