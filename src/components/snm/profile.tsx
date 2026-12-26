// Camps, tryouts and trainers: since 2026-12-26 this draws the shared profile template (OrgFrame in
// src/components/mgp/org-profile.tsx), the same as clubs, teams and the guest play listings.
// Earlier design: breadcrumb bar with Save/Share and owner tools, breadcrumb bar with Save/Share and owner tools, identity block
// (cover art + crest, name, place, key facts, primary action next to the name), then the main
// column and a sticky action sidebar. Every section passed in is the page's existing component,
// so ownership checks, inline editing, reviews, events and posts keep working unchanged.
import type { ReactNode } from "react";
import { Crumbs, realImage } from "./cards";
import { SaveButton } from "./saved";
import { ShareLink } from "./share-link";
import { defaultListingImage } from "@/lib/mgp-default-images";
import { OrgFrame, OrgFacts, OrgSideImage, OrgSideFooter } from "@/components/mgp/org-profile";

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
  const path = save.href || "/";
  const hint = `${save.name} ${save.place || ""}`;
  void artContain;
  // Same template as clubs, teams and the guest play listings (Neil 2026-12-26: "everything is the same").
  return (
    <OrgFrame
      title={title}
      titleText={save.name}
      sub={where}
      pic={crest || cover}
      picIsLogo={!!crest}
      heroImage={cover || defaultListingImage(path, "inner", hint)}
      heroPosition={artPosition ?? 50}
      crumbs={<Crumbs items={crumbs} />}
      tools={<><SaveButton item={save} withText /><ShareLink url={shareUrl} title={save.name} />{tools}</>}
      sideImage={<OrgSideImage src={cover} fallback={defaultListingImage(path, "thumb", hint)} alt={save.name} position={artPosition ?? 50} />}
      side={(
        <>
          {(eyebrow || (badges && badges.length > 0)) && (
            <div className="sn-badges">
              {eyebrow && <span className="sn-badge">{eyebrow}</span>}
              {(badges || []).map((b) => <span key={b.label} className={`sn-badge ${b.tone === "green" ? "sn-green" : ""}`}>{b.label}</span>)}
            </div>
          )}
          <OrgFacts facts={shownFacts.map((f) => ({
            icon: factIcon(f.label),
            label: f.label,
            value: f.href ? <a href={f.href} {...(f.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{f.value}{f.external ? " ↗" : ""}</a> : f.value,
          }))} />
          {actions && <div className="op-shellside">{actions}</div>}
          <OrgSideFooter />
          {side && <div className="op-shellside">{side}</div>}
        </>
      )}
    >
      {tagline && <div className="op-card"><div className="op-tagline">{tagline}</div></div>}
      <div className="op-shell">{children}</div>
    </OrgFrame>
  );
}

/** Thin icon for a fact row, from its label. */
function factIcon(label: string): string {
  const l = label.toLowerCase();
  if (/date|when|day|season|deadline/.test(l)) return "calendar-days";
  if (/time|hour/.test(l)) return "clock";
  if (/age|player|team|level/.test(l)) return "users";
  if (/gender/.test(l)) return "user-round";
  if (/cost|price|fee|rate/.test(l)) return "tags";
  if (/location|where|city|address|area|venue/.test(l)) return "map-pin";
  if (/web|site|link/.test(l)) return "globe";
  if (/phone/.test(l)) return "phone";
  if (/coach|trainer|organizer|director|host/.test(l)) return "user-round";
  if (/league|club/.test(l)) return "shield";
  if (/experience|cert|license/.test(l)) return "award";
  return "compass";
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
