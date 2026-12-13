"use client";

import { useOptimistic, useTransition } from "react";
import { toggleFavorite } from "@/app/actions/favorites";

/** Heart toggle (Figma: heart on Hotel Card). Optimistic: flips instantly, the server action persists it. */
export function FavoriteButton({ propertyId, saved, returnTo, className = "" }: { propertyId: string; saved: boolean; returnTo: string; className?: string }) {
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={optimistic ? "Bỏ lưu" : "Lưu chỗ ở này"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        start(async () => {
          setOptimistic(!optimistic);
          await toggleFavorite(propertyId, optimistic, returnTo);
        });
      }}
      className={`grid size-9 place-items-center rounded-full bg-surface shadow-card transition hover:scale-105 ${optimistic ? "text-ink-danger" : "text-ink"} ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 20.5L4.5 13C3 11.5 2 10 2 8.2C2 5.3 4.3 3 7.2 3C9.1 3 10.5 3.9 12 5.5C13.5 3.9 14.9 3 16.8 3C19.7 3 22 5.3 22 8.2C22 10 21 11.5 19.5 13L12 20.5Z"
          fill={optimistic ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
