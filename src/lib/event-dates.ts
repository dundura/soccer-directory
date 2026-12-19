// Start and end days from the free-text dates owners type on events and tryouts
// ("2027-01-10", "3/5/26", "June 15-18, 2026", "January - February 2027", "Spring 2027",
// "Saturday April 11, 2026", "June 27th to July 11th, 2026"). Dates are calendar days
// (no time zone), returned as "YYYY-MM-DD" so they sort and compare as plain strings.
// A missing year falls back to `fallbackYear` (the record's created/updated year).
// Unreadable text returns {} so callers can keep the event and sort it last.

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const SEASONS: Record<string, [number, number]> = { spring: [3, 5], summer: [6, 8], fall: [9, 11], autumn: [9, 11] };

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

function monthOf(word: string): number {
  const w = word.toLowerCase();
  if (w === "match") return 3; // "Match 22 2026" (typo for March) is in the live data
  // Whole month names or their abbreviations only, so "Junior" or "decided" never read as months.
  const i = MONTHS.findIndex((m) => w.length >= 3 && m.startsWith(w));
  return i < 0 ? 0 : i + 1;
}

export type DayRange = { start?: string; end?: string };

export function parseDayRange(text: string | null | undefined, fallbackYear?: number): DayRange {
  if (!text) return {};
  const s = text.replace(/(\d+)(st|nd|rd|th)\b/gi, "$1").replace(/[–—]/g, "-").trim();

  // ISO days: "2027-01-10" or "2027-01-10 to 2027-01-12"
  const isoDays = [...s.matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})/g)].map((m) => iso(+m[1], +m[2], +m[3]));
  if (isoDays.length) return { start: isoDays[0], end: isoDays[isoDays.length - 1] };

  // US numeric days: "3/5/26", "11/10/2026"
  const numeric = [...s.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)].map((m) => {
    let y = m[3] ? +m[3] : fallbackYear || 0;
    if (y && y < 100) y += 2000;
    return y ? iso(y, +m[1], +m[2]) : "";
  }).filter(Boolean);
  if (numeric.length) return { start: numeric[0], end: numeric[numeric.length - 1] };

  const years = [...s.matchAll(/\b(20\d{2})\b/g)].map((m) => +m[1]);
  const year = years.length ? years[years.length - 1] : fallbackYear;

  // Month words with optional day numbers: "June 15-18, 2026", "March 24, 31, April 14, 28",
  // "June 27 to July 11, 2026", "January - February 2027", "Now-May 12".
  const tokens = [...s.matchAll(/\b([A-Za-z]{3,})\.?(?:\s+(\d{1,2})(?!\d))?((?:\s*(?:,|-|&|and|to)\s*\d{1,2}(?!\d))*)/g)]
    .map((m) => ({ month: monthOf(m[1]), day: m[2] ? +m[2] : 0, more: [...(m[3] || "").matchAll(/(\d{1,2})/g)].map((x) => +x[1]) }))
    .filter((t) => t.month);
  if (tokens.length && year) {
    const first = tokens[0], last = tokens[tokens.length - 1];
    const startYear = first.month > last.month && years.length < 2 ? year - 1 : (years[0] ?? year);
    const lastDayNum = last.more.length ? last.more[last.more.length - 1] : last.day;
    return {
      start: iso(startYear, first.month, first.day || 1),
      end: iso(year, last.month, lastDayNum || lastDay(year, last.month)),
    };
  }

  // Seasons: "Spring 2027", "Winter 2026/27"
  const season = s.toLowerCase().match(/\b(spring|summer|fall|autumn|winter)\b/);
  if (season && year) {
    if (season[1] === "winter") return { start: iso(year, 12, 1), end: iso(year + 1, 2, lastDay(year + 1, 2)) };
    const [a, b] = SEASONS[season[1]];
    return { start: iso(year, a, 1), end: iso(year, b, lastDay(year, b)) };
  }

  // A bare year: "2027" or "2026-2027 season"
  if (years.length) return { start: iso(years[0], 1, 1), end: iso(years[years.length - 1], 12, 31) };
  return {};
}

/** Today as "YYYY-MM-DD" in US Eastern time (the site's home zone). */
export function todayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Ended once the whole (inclusive) end day has passed. Unknown dates never count as ended. */
export function dayRangeEnded(range: DayRange, today = todayIso()): boolean {
  const end = range.end || range.start;
  return !!end && end < today;
}

/** "2027-01-10" -> "January 10, 2027"; ranges in the same month/year are shortened. */
export function formatDayRange(range: DayRange): string {
  const fmt = (d: string, withYear = true) => {
    const [y, m, day] = d.split("-").map(Number);
    const month = new Date(Date.UTC(2000, m - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    return withYear ? `${month} ${day}, ${y}` : `${month} ${day}`;
  };
  if (!range.start) return "";
  if (!range.end || range.end === range.start) return fmt(range.start);
  const [sy, sm] = range.start.split("-");
  const [ey, em, ed] = range.end.split("-");
  if (sy === ey && sm === em) return `${fmt(range.start, false)} – ${Number(ed)}, ${sy}`;
  if (sy === ey) return `${fmt(range.start, false)} – ${fmt(range.end)}`;
  return `${fmt(range.start)} – ${fmt(range.end)}`;
}
