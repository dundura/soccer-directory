// ECNL club hero (Neil 2026-12-24): the club's name in the magazine font (Oswald, as on the MLS
// academy hero) printed on the ECNL art, with a small "ECNL GIRLS" / "ECNL BOYS" kicker.
// Two sizes, one look: "wide" is the full-width hero on the club profile pages (with the club search);
// "cover" is the lead picture on the 50 club guide posts. The name is styled text, not a heading.
// Once a club has its own art (not the generic ECNL picture), the overlay switches off.
import type { ReactNode } from "react";
import { ECNL_GENERIC_ART, ECNL_LABEL, isGenericEcnlArt, type EcnlSide } from "@/data/ecnl-profiles";
import "./ecnl-club.css";

function sizeClass(name: string) {
  const n = name.length;
  return n > 26 ? " ech-xl" : n > 17 ? " ech-l" : "";
}

export function EcnlClubHero({ side, name, line, variant, art, alt, children, kicker, overlay: forceOverlay, badge }: {
  side: EcnlSide;
  /** Shown above the kicker on the wide overlay hero (the Girls Academy profiles pass the club crest). */
  badge?: ReactNode;
  /** Replaces the "ECNL GIRLS" kicker (the Girls Academy profiles reuse this hero). */
  kicker?: string;
  /** Forces the name overlay on or off (default: on only for the generic ECNL art). */
  overlay?: boolean;
  name: string;
  line?: string;
  variant: "wide" | "cover";
  /** The picture to show; defaults to the generic ECNL art for the side. */
  art?: string | null;
  alt?: string;
  children?: ReactNode;
}) {
  const src = art || ECNL_GENERIC_ART[side];
  const overlay = forceOverlay ?? isGenericEcnlArt(src);
  const label = kicker ?? ECNL_LABEL[side];

  if (variant === "cover") {
    return (
      <figure className={`bl-cover ech-cover${overlay ? " ech-on" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt ?? `${name} ${label}`} width={1600} height={900} fetchPriority="high" decoding="async" />
        {overlay && (
          <div className="ech-copy" aria-hidden="true">
            <p className="ech-kicker">{label}</p>
            <p className={`ech-name${sizeClass(name)}`}>{name}</p>
            {line && <p className="ech-line">{line}</p>}
          </div>
        )}
      </figure>
    );
  }

  // The club's own header art: shown whole (it already carries the name), the search under it.
  if (!overlay) {
    return (
      <section className="ech-hero ech-art" aria-label={`${name} ${label}`}>
        <div className="ech-artin">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt ?? `${name} ${label} 2026-27`} width={1600} height={900} fetchPriority="high" decoding="async" />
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

  return (
    <section className="ech-hero" aria-label={`${name} ${label}`}>
      <div className="ech-top">
        <div className="ech-bg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
        </div>
        <div className="ech-in">
          {badge && <div className="ech-badge">{badge}</div>}
          <p className="ech-kicker">{label} · 2026–27</p>
          <p className={`ech-name${sizeClass(name)}`}>{name}<span>.</span></p>
          {line && <p className="ech-line">{line}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
