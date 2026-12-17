// End date of a guest-play listing, from its free-text dates ("June 15-18, 2026",
// "March 15, 2026", "03/15/2026") or an explicit ends_at. Safe on client and server.

export function parseEndDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  if (!/(\d{4})/.test(dateStr)) return null;
  // "January 14-18th, 2027" -> "January 14-18, 2027"
  dateStr = dateStr.replace(/(\d+)(st|nd|rd|th)\b/gi, "$1");
  // Ranges like "June 15-18, 2026": the end of the range.
  const range = dateStr.match(/(\w+)\s+\d+\s*[-–]\s*(\d+),?\s*(\d{4})/);
  if (range) {
    const d = new Date(`${range[1]} ${range[2]}, ${range[3]}`);
    if (!isNaN(d.getTime())) return d;
  }
  const single = dateStr.match(/(\w+\s+\d+),?\s*(\d{4})/);
  if (single) {
    const d = new Date(`${single[1]}, ${single[2]}`);
    if (!isNaN(d.getTime())) return d;
  }
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/** True once the listing's end date has passed (the whole end day still counts as open). */
export function hasEnded(opts: { endsAt?: string | null; dates?: string | null }, now = new Date()): boolean {
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const explicit = opts.endsAt ? new Date(String(opts.endsAt).slice(0, 10) + "T00:00:00") : null;
  const end = explicit && !isNaN(explicit.getTime()) ? explicit : parseEndDate(opts.dates);
  return !!end && end < today;
}
