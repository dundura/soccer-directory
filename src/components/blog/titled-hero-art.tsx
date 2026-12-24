// Titled hero art (Neil 2026-12-24: a page hero shows the titled art). The picture carries the headline,
// so it is shown whole on navy, like the independent MLS NEXT hero; the search sits on a band under it.
import type { TitledArt } from "@/data/guide-banners";

export function TitledHeroArt({ art }: { art: TitledArt }) {
  return (
    <div className="ih-art">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={art.src}
        srcSet={`${art.w960} 960w, ${art.src} 1600w`}
        sizes="(max-width: 1600px) 100vw, 1600px"
        alt={art.alt}
        width={1600}
        height={900}
        fetchPriority="high"
        decoding="async"
      />
    </div>
  );
}
