// Guest play posts for several events list them in the text, one per numbered line:
//   "1. Southeast College Boys Showcase, Gatlinburg, Tennessee: January 16-17, 2027"
// Each such line becomes its own "Upcoming events" row.
import { dayRangeEnded, parseDayRange, todayIso } from "./event-dates";

export type PostEvent = { name: string; dates: string; start: string; ended: boolean };

/** The numbered events in a post, or [] unless at least two lines have a name and readable dates. */
export function postEventList(body: string | null | undefined, createdAt?: string, today = todayIso()): PostEvent[] {
  const created = createdAt ? new Date(createdAt) : null;
  const year = created && !Number.isNaN(created.getTime()) ? created.getFullYear() : undefined;
  const out: PostEvent[] = [];
  for (const line of (body || "").split(/\r?\n/)) {
    const m = /^\s*\d{1,2}[.)]\s+(.+):\s+(.+?)\s*$/.exec(line);
    if (!m) continue;
    const dates = m[2].replace(/\s*\([^)]*\)/g, "").replace(/[.\s]+$/, "");
    // A real day is needed ("January 16-17", "2/13/27"), so times and prices never read as dates.
    if (!/[A-Za-z]{3,}\.?\s+\d{1,2}(?!\d)|\d{1,2}\/\d{1,2}/.test(dates)) continue;
    const range = parseDayRange(dates, year);
    if (!range.start) continue;
    out.push({ name: m[1].trim(), dates, start: range.start, ended: dayRangeEnded(range, today) });
  }
  return out.length >= 2 ? out : [];
}
