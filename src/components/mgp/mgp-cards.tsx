// Listing and article cards from the MyGuestPlayers redesign (Neil 2026-12-19). Server and client safe.
// Real listings only: the card shows the listing's own logo or photo, otherwise one of the default soccer photos
// (Neil 2026-12-23: previews always need an image).
import type { ReactNode } from "react";
import type { BoardItem } from "@/app/guest-play/board";
import { MgpIcon } from "./mgp-icon";
import { mgpDefaultPhoto } from "@/lib/mgp-default-photo";
import { FRAME_ASK, type ListingFrame } from "@/lib/listing-frame";

const FRAME_ROWS: [keyof ListingFrame, string][] = [["what", "What"], ["when", "When"], ["where", "Where"], ["more", "More"]];
// No visible labels, lines left-aligned (Neil 2026-12-26: "you don't have to show those words"). An empty field
// says what to ask about, since there is no label next to it.
const FRAME_ASK_TEXT: Record<keyof ListingFrame, string> = { what: "Ask for details", when: "Ask for dates", where: "Ask for location", more: "Ask for details" };

/** What / When / Where / More, always in this order with the same labels (Neil 2026-12-26). Cards: one line
 *  each, cut with an ellipsis. full: the listing page (lines wrap; More stays short, the full text is below). */
export function MgpFrame({ frame, full = false }: { frame: ListingFrame; full?: boolean }) {
  return (
    <dl className={`mg-frame ${full ? "mg-frame-full" : ""}`}>
      {/* The listing page's details card has no More line: the full text is right beside it (Neil 2026-12-26). */}
      {FRAME_ROWS.filter(([k]) => !(full && k === "more")).map(([k, label]) => (
        <div key={k} className={`mg-f-${k}`}>
          <dt className="sr-only">{label}</dt>
          <dd className={frame[k] === FRAME_ASK ? "mg-ask" : undefined}>{frame[k] === FRAME_ASK ? FRAME_ASK_TEXT[k] : frame[k]}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "Mar 6–8, 2027" / "Feb 27 – Mar 1, 2027" from date-only YYYY-MM-DD values (no time zone shifts). */
export function mgpDateRange(start?: string, end?: string): string {
  const parse = (v?: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || "");
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)) : null;
  };
  const s = parse(start) || parse(end);
  const e = parse(end);
  if (!s) return "";
  const fmt = (d: Date, year: boolean) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: year ? "numeric" : undefined, timeZone: "UTC" });
  if (!e || +e === +s) return fmt(s, true);
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  if (sameYear && s.getUTCMonth() === e.getUTCMonth()) return `${fmt(s, false)}–${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  return `${fmt(s, !sameYear)} – ${fmt(e, true)}`;
}

function kindTag(item: BoardItem, showPlayer: boolean): { label: string; icon: string; past?: boolean } | null {
  if (item.past) return { label: "Past tryout", icon: "flag", past: true };
  if (item.kind === "player") return showPlayer ? { label: "Player", icon: "user-round" } : null;
  if (item.tryout) return { label: "Tryout", icon: "flag" };
  if (item.trip) return { label: "International trip", icon: "plane" };
  if (item.showcase) return { label: "Showcase", icon: "star" };
  // Cards with the 4 lines say "event or club team" in What, so the plain tag only shows on All listings.
  if (item.frame && !showPlayer) return null;
  return { label: "Team opening", icon: "users" };
}

export function MgpListingCard({ item, showPlayerTag = false, eager = false }: { item: BoardItem; showPlayerTag?: boolean; eager?: boolean }) {
  const player = item.kind === "player";
  const tag = kindTag(item, showPlayerTag);
  // Only when the start date is known: an end date alone would read like a one-day event.
  const dates = item.startDate ? mgpDateRange(item.startDate, item.endDate) : "";
  const external = /^https?:\/\//.test(item.href);
  return (
    <li className={`mg-card mg-panel ${player ? "mg-athlete" : ""}`}>
      <a className="mg-card-open" href={item.href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        <div className={`mg-photo ${item.image && item.logo ? "mg-logo" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image || mgpDefaultPhoto(item.id)} alt="" className={item.avatar ? "mg-av" : undefined} loading={eager ? "eager" : "lazy"} decoding="async" />
          {tag && <span className={`mg-tag ${tag.past ? "mg-past" : ""}`}><MgpIcon name={tag.icon} size={15} />{tag.label}</span>}
        </div>
        <div className="mg-card-text">
          <h3>{item.title}</h3>
          {item.frame ? <MgpFrame frame={item.frame} /> : (
            <>
              {item.meta && <p className="mg-subline">{item.meta}</p>}
              {dates && <div className="mg-meta"><MgpIcon name="calendar-days" size={17} /><span>{dates}</span></div>}
              {item.blurb && <p className="mg-blurb">{item.blurb}</p>}
            </>
          )}
        </div>
      </a>
    </li>
  );
}

export function MgpCards({ items, showPlayerTag = false, eagerFirst = 0 }: { items: BoardItem[]; showPlayerTag?: boolean; eagerFirst?: number }) {
  return (
    <ul className="mg-cards">
      {items.map((i, n) => <MgpListingCard key={i.id} item={i} showPlayerTag={showPlayerTag} eager={n < eagerFirst} />)}
    </ul>
  );
}

export function MgpSectionTop({ title, href, cta = "View all", id }: { title: string; href?: string; cta?: string; id?: string }) {
  return (
    <div className="mg-stop">
      <h2 id={id}>{title}</h2>
      {href && <a href={href}>{cta}<MgpIcon name="chevron-right" size={17} /></a>}
    </div>
  );
}

export function MgpEmpty({ title, text, href = "/guest-play/posts/new", cta = "Post a listing", icon = "search", onReset }: { title: string; text: string; href?: string; cta?: string; icon?: string; onReset?: () => void }) {
  return (
    <div className="mg-empty mg-panel">
      <MgpIcon name={icon} size={32} />
      <h2>{title}</h2>
      <p>{text}</p>
      {onReset
        ? <button type="button" className="mg-btn mg-navy" onClick={onReset}>{cta}</button>
        : <a className="mg-btn mg-navy" href={href}>{cta}</a>}
    </div>
  );
}

export type MgpGuide = { slug: string; title: string; excerpt?: string; category?: string; image?: string; imageAlt?: string; w?: number; h?: number; footer?: string };

export function MgpGuideCard({ g, eager = false }: { g: MgpGuide; eager?: boolean }) {
  return (
    <li style={{ display: "flex" }}>
      <a href={`/blog/${g.slug}`} className="mg-gcard mg-panel">
        {g.image && (
          <div className="mg-gphoto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.image} alt={g.imageAlt || ""} width={g.w || 1200} height={g.h || 675} loading={eager ? "eager" : "lazy"} decoding="async" />
          </div>
        )}
        <div className="mg-gbody">
          {g.category && <span className="mg-topic">{g.category}</span>}
          <h3>{g.title}</h3>
          {g.excerpt && <p>{g.excerpt}</p>}
          <span className="mg-read">{g.footer || "Read article"} <MgpIcon name="arrow-right" size={16} /></span>
        </div>
      </a>
    </li>
  );
}

/** Navy banner at the top of Browse, Tryouts and Blog. */
export function MgpBanner({ title, text, action, variant }: { title: string; text?: string; action?: ReactNode; variant?: "try" }) {
  return (
    <section className={`mg-banner ${variant === "try" ? "mg-try" : ""}`}>
      <div className="mg-wrap">
        <div>
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
        {action}
      </div>
    </section>
  );
}

/** One compact listing row for the Browse list (Neil 2026-12-19: "more listing based", list on the left). */
export function MgpListRow({ item, showPlayerTag = false, eager = false }: { item: BoardItem; showPlayerTag?: boolean; eager?: boolean }) {
  const player = item.kind === "player";
  const tag = kindTag(item, showPlayerTag);
  const dates = item.startDate ? mgpDateRange(item.startDate, item.endDate) : "";
  const external = /^https?:\/\//.test(item.href);
  return (
    <li className="mg-row">
      <a href={item.href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        <div className={`mg-rowthumb ${item.image && item.logo ? "mg-logo" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image || mgpDefaultPhoto(item.id, "thumb")} alt="" className={item.avatar ? "mg-av" : undefined} loading={eager ? "eager" : "lazy"} decoding="async" />
        </div>
        <div className="mg-rowtext">
          {tag && <span className={`mg-rowtag ${tag.past ? "mg-past" : ""}`}><MgpIcon name={tag.icon} size={13} />{tag.label}</span>}
          <h3>{item.title}</h3>
          {item.frame ? <MgpFrame frame={item.frame} /> : (
            <>
              {item.meta && <p className="mg-subline">{item.meta}</p>}
              {dates && <div className="mg-meta"><MgpIcon name="calendar-days" size={15} /><span>{dates}</span></div>}
            </>
          )}
        </div>
        <MgpIcon name="chevron-right" size={20} />
      </a>
    </li>
  );
}
