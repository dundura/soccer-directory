// Titled hero art (Neil 2026-12-24: a page hero shows the titled art). The picture carries the headline,
// so it is shown whole on navy, like the independent MLS NEXT hero; the search sits on a band under it.
import type { TitledArt } from "@/data/guide-banners";

export function TitledHeroArt({ art }: { art: TitledArt }) {
  const w = art.w ?? 1600;
  const h = art.h ?? 900;
  return (
    <div className="ih-art">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={art.src}
        srcSet={`${art.w960} 960w, ${art.src} ${w}w`}
        sizes={`(max-width: ${w}px) 100vw, ${w}px`}
        alt={art.alt}
        width={w}
        height={h}
        style={art.w ? { maxWidth: art.w } : undefined}
        fetchPriority="high"
        decoding="async"
      />
    </div>
  );
}
