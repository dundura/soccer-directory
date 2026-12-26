// Listing page pieces from Neil's approved "Player-Listing-Square" design (2026-12-26):
// the details card rows (thin line icons), the "About <name>" block and the "Upcoming events" rows.
// Email and phone are never shown here: the Contact / Request to play button handles that.
import type { ReactNode } from "react";
import { displayValue } from "@/lib/listing-text";
import { ClampText } from "./listing-side";

// The mock's own thin line icons (24px grid, stroke 1.9).
const PATHS = {
  shirt: "M8 3L2 6l2 6 3-1v10h10V11l3 1 2-6-6-3a4 4 0 0 1-8 0Z",
  date: "M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M8 3v4m8-4v4M3 10h18",
  pin: "M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  world: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
} as const;
export type LineIconName = keyof typeof PATHS;

export function LineIcon({ name, size = 16 }: { name: LineIconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" fill="none" strokeWidth={1.9} aria-hidden="true" className="mg-li">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Host name of a website, for the card ("mateo.example.com"). */
function siteHost(url?: string | null): { href: string; host: string } | null {
  const u = (url || "").trim();
  if (!u) return null;
  const href = /^https?:\/\//i.test(u) ? u : /^[\w-]+(\.[\w-]+)+/.test(u) ? `https://${u}` : "";
  if (!href) return null;
  try { return { href, host: new URL(href).hostname.replace(/^www\./, "") }; } catch { return null; }
}

/** The icon rows of the details card: event (+N more) · age · Boy/Girl · position, dates, location,
 *  website, contact name. Empty values are left out. */
export function ListingFacts({ event, more = 0, tags = [], dates, where, website, contact, children }: {
  event?: string | null;
  more?: number;
  tags?: (string | null | undefined)[];
  dates?: string | null;
  where?: string | null;
  website?: string | null;
  contact?: string | null;
  /** Owner-only edits (e.g. the website edit) under the rows. */
  children?: ReactNode;
}) {
  const ev = displayValue(event);
  const tagList = tags.map((t) => displayValue(t)).filter(Boolean);
  const d = displayValue(dates), w = displayValue(where), c = displayValue(contact);
  const site = siteHost(website);
  return (
    <ul className="mg-facts">
      {(ev || tagList.length > 0) && (
        <li className="mg-facts-what">
          <LineIcon name="shirt" />
          <span>
            {ev && <>{ev}{more > 0 && <small> +{more} more</small>}</>}
            {tagList.map((t, i) => <span key={i}>{ev || i ? " · " : ""}{t}</span>)}
          </span>
        </li>
      )}
      {d && <li><LineIcon name="date" /><span>{d}</span></li>}
      {w && <li><LineIcon name="pin" /><span>{w}</span></li>}
      {site && <li><LineIcon name="world" /><a href={site.href} target="_blank" rel="noopener noreferrer nofollow">{site.host}</a></li>}
      {c && <li><LineIcon name="user" /><span>{c}</span></li>}
      {children}
    </ul>
  );
}

/** "ABOUT MATEO" + the text at 4 lines with a red More / Less. */
export function ListingAbout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mg-about" aria-labelledby="mg-about-h">
      <h2 id="mg-about-h" className="mg-disp">{title}</h2>
      <div className="mg-about-text"><ClampText>{children}</ClampText></div>
    </section>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Month abbreviation + day for the date box, from YYYY-MM-DD or free text ("Feb 13-14, 2027", "2/13/27"). */
export function monthDay(start?: string | null, text?: string | null): { month: string; day: string } | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(start || "");
  if (iso) return { month: MONTHS[+iso[2] - 1].toUpperCase(), day: iso[3] };
  const t = text || "";
  const named = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?!\d)/i.exec(t);
  if (named) return { month: named[1].toUpperCase(), day: named[2].padStart(2, "0") };
  const num = /\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/.exec(t);
  if (num && +num[1] >= 1 && +num[1] <= 12) return { month: MONTHS[+num[1] - 1].toUpperCase(), day: num[2].padStart(2, "0") };
  return null;
}

export type EventRow = {
  key: string;
  id?: string;
  date: { month: string; day: string } | null;
  name: string;
  /** "Feb 13-14, 2027 · Austin, TX" */
  meta: string;
  /** Extra muted line (ages, level, positions, original post). */
  sub?: ReactNode;
  /** Right side: Request to play / owner buttons. */
  action?: ReactNode;
  closed?: boolean;
};

/** "UPCOMING EVENTS": red month + big day, a divider, the event name and "dates · city, ST". */
export function UpcomingEvents({ rows, title = "Upcoming events", footer }: { rows: EventRow[]; title?: string; footer?: ReactNode }) {
  if (!rows.length) return null;
  return (
    <section id="events" className="mg-events scroll-mt-24" aria-labelledby="mg-events-h">
      <h2 id="mg-events-h" className="mg-disp">{title}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.key} id={r.id} data-closed={r.closed || undefined}>
            <b className="mg-ev-date">{r.date ? <>{r.date.month}<strong>{r.date.day}</strong></> : <LineIcon name="date" size={22} />}</b>
            <div className="mg-ev-body">
              <strong>{r.name}</strong>
              {r.meta && <span>{r.meta}</span>}
              {r.sub}
            </div>
            {r.action && <div className="mg-ev-act">{r.action}</div>}
          </li>
        ))}
      </ul>
      {footer}
    </section>
  );
}

/** "About Mateo" from a person's name; anything that doesn't look like a name gives plain "About". */
export function aboutTitle(name?: string | null): string {
  const n = (name || "").trim();
  if (n && /^[\p{L}'’-]+(\s+[\p{L}'’.-]+){0,3}$/u.test(n)) return `About ${n.split(/\s+/)[0]}`;
  return "About";
}
