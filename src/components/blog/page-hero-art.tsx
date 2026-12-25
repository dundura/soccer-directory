// Page hero with Neil's own titled art (pack 224, 2026-12-24: youth tournament + Girls Academy pages).
// The picture already carries the name and logo, so it is shown whole at article width, 16:9 on every
// screen (no crop, no second title on top); the line and search sit on the navy band under it.
import type { ReactNode } from "react";
import "./ecnl-club.css";

export type PageArt = { hero: string; hero960: string; social: string };

export function PageHeroArt({ art, alt, line, children }: { art: PageArt; alt: string; line?: string; children?: ReactNode }) {
  return (
    <section className="ech-hero ech-art ech-whole" aria-label={alt}>
      <div className="ech-artwrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art.hero}
          srcSet={`${art.hero960} 960w, ${art.hero} 1600w`}
          sizes="(max-width: 1144px) 100vw, 1080px"
          alt={alt}
          width={1600}
          height={900}
          fetchPriority="high"
          decoding="async"
        />
      </div>
      {(line || children) && (
        <div className="ech-bar">
          <div className="ech-in">
            {line && <p className="ech-line">{line}</p>}
            {children}
          </div>
        </div>
      )}
    </section>
  );
}
