// The same 4 lines on every guest play listing card and at the top of every listing page (Neil 2026-12-26):
// What (event or club team, age, level, positions), When (dates), Where (city, state), More (start of the
// listing's own about text). A missing value reads "Ask". Client safe (no DB).
import { formatEventDates, eventLocation, type GuestEvent } from "@/lib/guest-events-shared";
import { displayValue, plainText } from "@/lib/listing-text";

export type ListingFrame = { what: string; when: string; where: string; more: string };
export const FRAME_ASK = "Ask";

const join = (parts: (string | null | undefined)[]) => parts.map((p) => displayValue(p)).filter(Boolean).join(" · ");
const or = (v: string | null | undefined) => displayValue(v) || FRAME_ASK;

/** "Boys" / "Girls" for teams, "Boy" / "Girl" for one player. */
function genderWord(g: string | null | undefined, one: boolean): string {
  const v = (g || "").trim().toLowerCase();
  if (["boys", "boy", "male", "m"].includes(v)) return one ? "Boy" : "Boys";
  if (["girls", "girl", "female", "f"].includes(v)) return one ? "Girl" : "Girls";
  return (g || "").trim();
}
const ageGender = (age: string | null | undefined, g: string | null | undefined, one: boolean) => [displayValue(age), displayValue(genderWord(g, one))].filter(Boolean).join(" ");

/** The start of the about text, plain, on one line (cards cut it with an ellipsis). */
export function frameMore(text: string | null | undefined): string {
  const t = plainText(text || "").replace(/\s+/g, " ").trim();
  return t ? (t.length > 240 ? t.slice(0, 237).trimEnd() + "..." : t) : FRAME_ASK;
}

/** A team/club listing with its open events (next event first). No events: the guest spot is for the club team. */
export function teamFrame(opts: { events: GuestEvent[]; level?: string; city?: string; state?: string; country?: string; description?: string | null }): ListingFrame {
  const [next, ...rest] = opts.events;
  if (!next) {
    return { what: join(["Club team", opts.level]), when: FRAME_ASK, where: or([displayValue(opts.city), displayValue(opts.state)].filter(Boolean).join(", ")), more: frameMore(opts.description) };
  }
  const name = displayValue(next.name);
  const forWhat = name ? `${name}${rest.length ? ` +${rest.length} more` : ""}` : "Club team";
  const where = eventLocation(next, { city: opts.city, state: opts.state }) || displayValue(opts.country) || "";
  return {
    what: join([forWhat, ageGender(next.ageGroups.join(", "), next.gender, false), next.level || opts.level, next.positions]),
    when: or(formatEventDates(next)),
    where: or(where),
    more: frameMore(opts.description),
  };
}

/** A community post: team looking for players, or player looking for a team. */
export function postFrame(p: { kind: "team" | "player"; eventName?: string; eventDates?: string; ageGroup?: string; gender?: string; position?: string; level?: string; location?: string; body?: string }): ListingFrame {
  const what = p.kind === "team"
    // Posts keep the event in free text when the eventName field is empty, so no "Club team" guess here.
    ? join([p.eventName, ageGender(p.ageGroup, p.gender, false), p.level, p.position])
    : join([ageGender(p.ageGroup, p.gender, true), p.position, p.level]);
  return { what: or(what), when: or(p.eventDates), where: or(p.location), more: frameMore(p.body) };
}

/** A player profile open to guest play (no dates on profiles). */
export function playerProfileFrame(pl: { birthYear?: string; gender?: string; position?: string; secondaryPosition?: string; level?: string; league?: string; city?: string; state?: string; description?: string }): ListingFrame {
  return {
    what: or(join([ageGender(pl.birthYear, pl.gender, true), [pl.position, pl.secondaryPosition].filter(Boolean).join(" / "), pl.league || pl.level])),
    when: FRAME_ASK,
    where: or([pl.city, pl.state].filter(Boolean).join(", ")),
    more: frameMore(pl.description),
  };
}

/** A Quick Post (free text with a few tags). */
export function quickFrame(q: { kind: string; ages: string[]; gender?: string; teamName?: string; city?: string; states: string[]; eventDates?: string; message: string }): ListingFrame {
  const team = q.kind !== "player";
  return {
    what: or(join([team ? q.teamName : "", ageGender(q.ages.join(", "), q.gender, !team)])),
    when: or(q.eventDates),
    where: or([q.city, q.states.join(", ")].filter(Boolean).join(", ")),
    more: frameMore(q.message),
  };
}

/** Headings end with a period (Neil 2026-12-24); names that already end in punctuation are left alone. */
export function withPeriod(t: string): string {
  const s = (t || "").trim();
  return !s || /[.!?)]$/.test(s) ? s : `${s}.`;
}
