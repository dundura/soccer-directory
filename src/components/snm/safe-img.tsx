"use client";

// Listing photos are owner-supplied URLs; a dead link falls back to the plain tile.
export function SafeImg({ src, alt = "" }: { src: string; alt?: string }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.parentElement?.classList.add("sn-empty"); }}
    />
  );
}
