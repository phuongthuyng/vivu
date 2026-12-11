/** Illustrated placeholder until real photos are uploaded through the Extranet (mirrors the Figma "Image" scenes). */
const SCENES: Record<string, [string, string]> = {
  "da-lat": ["#B9C6E8", "#4E7D6A"],
  "phu-quoc": ["#7FD3F0", "#F2D7A0"],
  "hoi-an": ["#F7B267", "#8C4A2F"],
  "da-nang": ["#FFB38A", "#2A6F97"],
  "sa-pa": ["#C9E4CA", "#55828B"],
  "ha-long": ["#A8DADC", "#1D6A72"],
  "hotel-room": ["#F1E3D3", "#C9A27E"],
  "resort-pool": ["#8FD6E1", "#F4E1B5"],
};

export function Cover({ scene, label, className = "" }: { scene?: string | null; label?: string; className?: string }) {
  const [top, bottom] = SCENES[scene ?? ""] ?? ["#CFE8E6", "#00988F"];
  return (
    <div
      aria-hidden={!label}
      role={label ? "img" : undefined}
      aria-label={label}
      className={`overflow-hidden ${className.includes("absolute") ? "" : "relative"} ${className}`}
      style={{ background: `linear-gradient(160deg, ${top} 0%, ${top} 45%, ${bottom} 100%)` }}
    >
      <div className="absolute -right-6 top-6 size-16 rounded-full bg-white/60" />
      <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: `linear-gradient(180deg, transparent, ${bottom})` }} />
    </div>
  );
}
