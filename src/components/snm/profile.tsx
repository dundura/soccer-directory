// Redesigned listing profile: breadcrumb bar with Save/Share and owner tools, identity block
// (cover art + crest, name, place, key facts, primary action next to the name), then the main
// column and a sticky action sidebar. Every section passed in is the page's existing component,
// so ownership checks, inline editing, reviews, events and posts keep working unchanged.
import type { ReactNode } from "react";
import { Crumbs, realImage } from "./cards";
import { SaveButton } from "./saved";
import { ShareLink } from "./share-link";
import { ClickableImage } from "@/components/clickable-image";

export type Fact = { label: string; value?: string | number | null; href?: string; external?: boolean };

export function ProfileShell({
  crumbs, tools, save, shareUrl, art, artPosition, artContain, logo, eyebrow, title, tagline, where, badges, facts, actions, side, children,
}: {
  crumbs: [string, string?][];
  tools?: ReactNode;
  save: { href: string; name: string; kind?: string; place?: string; image?: string | null };
  shareUrl: string;
  art?: string | null;
  artPosition?: number;
  artContain?: boolean;
  logo?: string | null;
  eyebrow?: string;
  title: ReactNode;
  tagline?: ReactNode;
  where?: string;
  badges?: { label: string; tone?: "green" }[];
  facts?: Fact[];
  actions?: ReactNode;
  side?: ReactNode;
  children: ReactNode;
}) {
  const shownFacts = (facts || []).filter((f) => f.value !== undefined && f.value !== null && String(f.value).trim() !== "");
  const cover = realImage(art);
  const crest = realImage(logo);
  return (
    <div className="sn-page sn-flatcards">
      <div className="sn-wrap sn-detailbar">
        <Crumbs items={crumbs} />
        <div className="sn-profiletools">
          <SaveButton item={save} withText />
          <ShareLink url={shareUrl} title={save.name} />
          {tools}
        </div>
      </div>
      <div className="sn-wrap">
        <div className="sn-identity">
          <div className={`sn-profileart ${!cover && crest ? "sn-contain" : ""}`}>
            {cover ? (
              <ClickableImage src={cover} alt={save.name} className={`w-full h-full ${artContain ? "object-contain" : "object-cover"}`} style={{ objectPosition: `center ${artPosition ?? 50}%` }} />
            ) : crest ? (
              <ClickableImage src={crest} alt={save.name} className="w-full h-full object-contain p-[12%] bg-white" />
            ) : (
              <div className="w-full h-full grid place-items-center bg-gradient-to-br from-[#eff5fb] to-[#e5edf6]">
                <img src="/logo.png" alt="" className="w-24 h-24 opacity-40 rounded-full" />
              </div>
            )}
            {cover && crest && <img className="sn-crest" src={crest} alt={`${save.name} logo`} />}
          </div>
          <div className="sn-intro">
            {eyebrow && <div className="sn-eyebrow">{eyebrow}</div>}
            {title}
            {tagline && <div className="sn-tagline">{tagline}</div>}
            {where && <p className="sn-where">{where}</p>}
            {badges && badges.length > 0 && (
              <div className="sn-badges">{badges.map((b) => <span key={b.label} className={`sn-badge ${b.tone === "green" ? "sn-green" : ""}`}>{b.label}</span>)}</div>
            )}
            {shownFacts.length > 0 && (
              <dl className="sn-keyfacts">
                {shownFacts.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>
                      {f.href ? (
                        <a href={f.href} {...(f.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{f.value}{f.external ? " ↗" : ""}</a>
                      ) : f.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {actions && <div className="sn-mainaction">{actions}</div>}
          </div>
        </div>
        <div className="sn-profilebelow">
          <div className="sn-profilemain">{children}</div>
          {side && <aside className="sn-profileside">{side}</aside>}
        </div>
      </div>
    </div>
  );
}

export function SectionHead({ title, edit }: { title: string; edit?: ReactNode }) {
  return (
    <div className="sn-sectionhead">
      <h2>{title}</h2>
      {edit}
    </div>
  );
}

export function externalUrl(url?: string | null) {
  if (!url) return undefined;
  return url.startsWith("http") ? url : `https://${url}`;
}
