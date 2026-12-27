// Past events on the /camps and /tournaments lists (Neil 2026-12-26: "old ones need to be in past
// events and collapsed"). A listing is past once the last day of its free-text `dates` has gone by.
// Unreadable dates are never past, so they stay in the main list.
import { parseDayRange, todayIso } from "./event-dates";

/** The day ("YYYY-MM-DD") a listing ended, or undefined while it is upcoming or its dates are unreadable. */
export function listingEndedOn(dates: string | null | undefined, createdAt: unknown, today: string): string | undefined {
  if (!dates || !dates.trim()) return undefined;
  const created = createdAt ? new Date(createdAt as string) : null;
  const createdDay = created && !Number.isNaN(created.getTime()) ? todayIso(created) : "";
  // A date without a year ("July 20 - July 24") is read in the year the listing was added ...
  const range = parseDayRange(dates, createdDay ? Number(createdDay.slice(0, 4)) : undefined);
  let end = range.end || range.start;
  if (!end) return undefined;
  // ... unless that lands before the listing was added; then it means the following year.
  const hasYear = /\b(19|20)\d{2}\b/.test(dates) || /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(dates);
  if (!hasYear && createdDay && end < createdDay) end = `${Number(end.slice(0, 4)) + 1}${end.slice(4)}`;
  return end < today ? end : undefined;
}
