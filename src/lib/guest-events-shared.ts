// Several events on one team/club guest-play listing. Client-safe (no DB).
import { AGE_GROUPS, GENDERS, US_STATE_CODES, normalizeState } from "@/lib/guest-community";
import { hasEnded } from "@/lib/listing-dates";
import { LISTING_TITLE_MAX, displayValue } from "@/lib/listing-text";
import { checkOptionalHttpUrl } from "@/lib/safe-url";

export const MAX_EVENTS = 20;
/** Id of the one event built from an older listing's own columns (no row in guest_opportunity_events yet). */
export const LEGACY_EVENT_ID = "listing";

export type GuestEvent = {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD or ""
  endDate: string; // YYYY-MM-DD or ""
  datesText: string; // free text carried over from older listings
  ageGroups: string[];
  gender: string;
  city: string; // "" = the listing's
  state: string; // "" = the listing's
  level: string; // "" = the listing's
  positions: string;
  originalPostUrl: string;
  status: "open" | "filled";
  /** A tryout for permanent roster spots (listed on /tryouts), not a guest player call. */
  tryout: boolean;
};

export const blankEvent = (): GuestEvent => ({
  id: "", name: "", startDate: "", endDate: "", datesText: "", ageGroups: [], gender: "",
  city: "", state: "", level: "", positions: "", originalPostUrl: "", status: "open", tryout: false,
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function ymd(s: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  return m ? [Number(m[1]), Number(m[2]) - 1, Number(m[3])] : null;
}

/** "Jan 16-17, 2027", "Jan 30-Feb 1, 2027", "Dec 28, 2026-Jan 2, 2027"; falls back to the free text. */
export function formatEventDates(e: Pick<GuestEvent, "startDate" | "endDate" | "datesText">): string {
  const a = ymd(e.startDate);
  const b = ymd(e.endDate) || a;
  if (!a || !b) return (e.datesText || "").trim();
  const [ay, am, ad] = a, [by, bm, bd] = b;
  if (ay === by && am === bm && ad === bd) return `${MONTHS[am]} ${ad}, ${ay}`;
  if (ay === by && am === bm) return `${MONTHS[am]} ${ad}-${bd}, ${ay}`;
  if (ay === by) return `${MONTHS[am]} ${ad}-${MONTHS[bm]} ${bd}, ${ay}`;
  return `${MONTHS[am]} ${ad}, ${ay}-${MONTHS[bm]} ${bd}, ${by}`;
}

/** Past once its end date (or start date, or free-text dates) is before today. */
export function eventHasEnded(e: GuestEvent, now = new Date()): boolean {
  const end = e.endDate || e.startDate;
  return end ? hasEnded({ endsAt: end }, now) : hasEnded({ dates: e.datesText }, now);
}

export const eventIsOpen = (e: GuestEvent, now = new Date()) => e.status !== "filled" && !eventHasEnded(e, now);

export const eventAgeGender = (e: GuestEvent) => [e.ageGroups.join(", "), e.gender].filter(Boolean).join(" ");

export function eventLocation(e: GuestEvent, listing: { city?: string; state?: string }, short = false): string {
  const city = e.city || (e.state ? "" : listing.city || "");
  const state = e.state || listing.state || "";
  const st = short ? US_STATE_CODES[normalizeState(state)] || state : state;
  return [city, st].filter(Boolean).join(", ");
}

/** Trim, check and tidy the rows from the form. Errors are keyed by row index. */
export function validateEvents(raw: unknown): { events: GuestEvent[]; errors: Record<number, string> } {
  const list = Array.isArray(raw) ? raw : [];
  const errors: Record<number, string> = {};
  const events: GuestEvent[] = [];
  const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
  if (list.length === 0) errors[0] = "Add at least one event.";
  if (list.length > MAX_EVENTS) errors[MAX_EVENTS] = `Up to ${MAX_EVENTS} events per listing.`;
  list.slice(0, MAX_EVENTS).forEach((r: Record<string, unknown>, i) => {
    const e: GuestEvent = {
      id: str(r?.id, 64),
      name: String(r?.name ?? "").trim(),
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(str(r?.startDate)) ? str(r?.startDate) : "",
      endDate: /^\d{4}-\d{2}-\d{2}$/.test(str(r?.endDate)) ? str(r?.endDate) : "",
      datesText: str(r?.datesText, 80),
      ageGroups: (Array.isArray(r?.ageGroups) ? r.ageGroups : []).map((a) => str(a, 20)).filter((a) => (AGE_GROUPS as readonly string[]).includes(a)),
      gender: str(r?.gender, 10),
      city: str(r?.city, 80),
      state: r?.state ? normalizeState(str(r.state, 40)) : "",
      level: str(r?.level, 80),
      positions: str(r?.positions, 200),
      originalPostUrl: str(r?.originalPostUrl, 500),
      status: r?.status === "filled" ? "filled" : "open",
      tryout: r?.tryout === true,
    };
    if (e.endDate && e.startDate && e.endDate < e.startDate) [e.startDate, e.endDate] = [e.endDate, e.startDate];
    if (e.startDate && !e.endDate) e.endDate = e.startDate;
    const problems: string[] = [];
    if (!displayValue(e.name)) problems.push("add the event name");
    else if (e.name.length > LISTING_TITLE_MAX) problems.push(`keep the event name to ${LISTING_TITLE_MAX} characters`);
    if (!e.startDate && !e.datesText) problems.push("add the dates");
    if (e.ageGroups.length === 0) problems.push("pick an age group");
    if (!(GENDERS as readonly string[]).includes(e.gender)) problems.push("pick boys, girls or coed");
    if (e.state && !US_STATE_CODES[e.state]) problems.push("pick a state from the list");
    const link = checkOptionalHttpUrl(e.originalPostUrl);
    if (!link.ok) problems.push("the Facebook link must start with https://");
    else e.originalPostUrl = link.value || "";
    if (problems.length) errors[i] = problems.join(", ").replace(/^./, (c) => c.toUpperCase()) + ".";
    events.push(e);
  });
  return { events, errors };
}
