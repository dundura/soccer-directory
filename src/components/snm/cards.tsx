// Redesign listing cards (grid card and list row). Server-safe; only the save button is a client island.
import type { ReactNode } from "react";
import { Icon } from "./icon";
import { SaveButton } from "./saved";
import { SafeImg } from "./safe-img";

export type CardListing = {
  href: string;
  name: string;
  kind?: string;          // "Club", "Camp" ...
  place?: string;         // "Raleigh, NC"
  facts?: (string | null | undefined)[];
  snippet?: string;
  image?: string | null;  // cover photo
  logo?: string | null;   // crest/logo (shown contained)
  featured?: boolean;
  icon?: string;          // monogram icon when there is no image
  artFallback?: boolean;  // club/team owner opted in to Soccer Near Me artwork when the cover is missing
};

/** Decorative Soccer Near Me artwork (opt-in clubs and teams only). Never an owner upload or structured data. */
export const DIRECTORY_ART = { banner: "/defaults/banner.webp", profile: "/defaults/profile.webp", logo: "/defaults/logo.webp" } as const;

const DEFAULT_IMAGE_HINTS = ["idf.webp", "news_soccer08", "ast_logo_shield_only_blue"];

/** Drop the site-wide placeholder images so empty records show the neutral monogram instead. */
export function realImage(url?: string | null): string | null {
  if (!url || url.startsWith("data:") || url.startsWith("color:")) return null;
  return DEFAULT_IMAGE_HINTS.some((h) => url.includes(h)) ? null : url;
}

export function plainText(html?: string | null, words = 30): string {
  if (!html) return "";
  const text = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const list = text.split(" ");
  return list.length > words ? list.slice(0, words).join(" ") + "…" : text;
}

export function placeOf(city?: string | null, state?: string | null) {
  return [city, state].filter(Boolean).join(", ");
}

function Visual({ l }: { l: CardListing }) {
  const photo = realImage(l.image);
  const logo = realImage(l.logo);
  if (photo) return <div className="sn-visual"><SafeImg src={photo} /></div>;
  if (l.artFallback) return <div className="sn-visual sn-art"><SafeImg src={DIRECTORY_ART.profile} /></div>;
  if (logo) return <div className="sn-visual sn-logo"><SafeImg src={logo} /></div>;
  return (
    <div className="sn-visual sn-empty">
      <span className="sn-monogram"><Icon name={l.icon || "shield"} size={34} strokeWidth={1.5} /><span>{l.kind}</span></span>
    </div>
  );
}

function Facts({ facts }: { facts?: CardListing["facts"] }) {
  const list = (facts || []).filter(Boolean) as string[];
  if (!list.length) return null;
  return (
    <p className="sn-facts">
      {list.map((f, i) => <span key={i}>{i > 0 && <b aria-hidden="true">·</b>}{f}</span>)}
    </p>
  );
}

function saveItem(l: CardListing) {
  return { href: l.href, name: l.name, kind: l.kind, place: l.place, image: realImage(l.logo) || realImage(l.image) };
}

export function GridCard({ l }: { l: CardListing }) {
  return (
    <article className="sn-card">
      <a href={l.href}>
        <Visual l={l} />
        <div className="sn-cardbody">
          {l.kind && <span className="sn-tag">{l.kind}{l.featured && <span className="sn-featured-badge">Featured</span>}</span>}
          <h3>{l.name}</h3>
          {l.place && <p className="sn-where"><Icon name="map-pin" size={16} />{l.place}</p>}
          <Facts facts={l.facts} />
        </div>
      </a>
      <SaveButton item={saveItem(l)} />
    </article>
  );
}

export function RowCard({ l, extra }: { l: CardListing; extra?: ReactNode }) {
  return (
    <article className="sn-rowcard">
      <a href={l.href}>
        <Visual l={l} />
        <div className="sn-cardbody">
          {l.kind && <span className="sn-tag">{l.kind}{l.featured && <span className="sn-featured-badge">Featured</span>}</span>}
          <h3>{l.name}</h3>
          {l.place && <p className="sn-where"><Icon name="map-pin" size={16} />{l.place}</p>}
          <Facts facts={l.facts} />
          {l.snippet && <p className="sn-snippet">{l.snippet}</p>}
        </div>
      </a>
      {extra && <div className="pb-4 -mt-2">{extra}</div>}
      <SaveButton item={saveItem(l)} />
    </article>
  );
}

export function SectionRow({ title, sub, href, linkLabel, as: Tag = "h2" }: { title: string; sub?: string; href?: string; linkLabel?: string; as?: "h2" | "h3" }) {
  return (
    <div className="sn-row">
      <div>
        <Tag className="sn-h2">{title}</Tag>
        {sub && <p>{sub}</p>}
      </div>
      {href && <a className="sn-arrow" href={href}>{linkLabel || "View all"} <Icon name="arrow-right" size={17} /></a>}
    </div>
  );
}

export function ListCTA() {
  return (
    <div className="sn-wrap sn-listcta">
      <div>
        <h2 className="sn-h2">Looking for players?</h2>
        <p>List your team, tryout or camp so local families can find you.</p>
      </div>
      <a className="sn-btn" href="/get-listed">Create a free listing</a>
    </div>
  );
}

export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="sn-crumb">
      <a href="/">Home</a>
      {items.map(([label, href], i) => (
        <span key={i} className="contents">
          <span aria-hidden="true">/</span>
          {href ? <a href={href}>{label}</a> : <span>{label}</span>}
        </span>
      ))}
    </nav>
  );
}
