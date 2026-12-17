// Shared option lists and helpers for the MyGuestPlayers community board
// (guest-play homepage, post form, post API). Safe to import on client and server.

export const LISTING_KINDS = {
  player: { category: "Looking for Team", label: "Player seeking a team" },
  team: { category: "Looking for Players", label: "Team seeking players" },
} as const;
export type ListingKind = keyof typeof LISTING_KINDS;

export const AGE_GROUPS = [
  "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18", "U19",
  "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "2011", "2010", "2009", "2008", "2007", "2006",
];
export const GENDERS = ["Boys", "Girls", "Coed"];
export const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward", "Any position"];
export const LEVELS = [
  "MLS NEXT", "ECNL", "ECNL Regional League (ECRL)", "Girls Academy", "NPL", "EDP", "DPL",
  "USYS National League", "Regional League", "State League", "Club Travel", "Rec Select", "Recreational", "Other",
];

import { LISTING_DESCRIPTION_MAX, LISTING_TITLE_MAX } from "./listing-text";

// title/body come from listing-text.ts so there is one place to change them.
export const LIMITS = { title: LISTING_TITLE_MAX, location: 120, body: LISTING_DESCRIPTION_MAX, short: 120, photos: 6 };

// Positions are free text on older listings ("CAM / CB", "Midfielder, Defender", "GK").
// Map them to the four broad lines so the Position filter works across both.
const POSITION_KEYWORDS: Record<string, RegExp> = {
  Goalkeeper: /\b(gk|goal ?keeper|keeper|goalie)\b/i,
  Defender: /\b(cb|lb|rb|fb|wb|fb\/wb|defen[cs]e|defender|back|sweeper)\b/i,
  Midfielder: /\b(cdm|cm|cam|dm|am|lm|rm|mid|midfield|midfielder)\b/i,
  Forward: /\b(st|cf|lw|rw|winger|wing|striker|forward|attacker)\b/i,
};

export function matchesPosition(text: string | undefined, wanted: string): boolean {
  if (!wanted) return true;
  if (!text) return false;
  if (/any/i.test(text)) return true;
  const re = POSITION_KEYWORDS[wanted];
  return re ? re.test(text) : text.toLowerCase().includes(wanted.toLowerCase());
}

/** "Raleigh, NC" -> "NC"; "Florida" -> "Florida". Used to build the Location filter. */
export function locationRegion(location: string | undefined): string {
  if (!location) return "";
  const parts = location.split(",").map((p) => p.trim()).filter(Boolean);
  return parts[parts.length - 1] || "";
}

/** US states with their postal codes (alert sign-ups and matching). */
export const US_STATE_CODES: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT",
  Delaware: "DE", "District of Columbia": "DC", Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL",
  Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD",
  Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT",
  Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA",
  "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT",
  Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY",
};
export const US_STATE_NAMES = Object.keys(US_STATE_CODES);

/** "NC", "nc", "North Carolina" -> "North Carolina". Unknown values are returned trimmed. */
export function normalizeState(value: string | undefined | null): string {
  const v = (value || "").trim();
  if (!v) return "";
  const byName = US_STATE_NAMES.find((n) => n.toLowerCase() === v.toLowerCase());
  if (byName) return byName;
  const byCode = US_STATE_NAMES.find((n) => US_STATE_CODES[n] === v.toUpperCase());
  return byCode || v;
}

/** Free-text post location "Charlotte, NC" -> { city: "Charlotte", state: "North Carolina" }. */
export function splitLocation(location: string | undefined | null): { city: string; state: string } {
  const parts = (location || "").split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { city: "", state: "" };
  if (parts.length === 1) {
    const st = normalizeState(parts[0]);
    return US_STATE_CODES[st] ? { city: "", state: st } : { city: parts[0], state: "" };
  }
  return { city: parts[0], state: normalizeState(parts[parts.length - 1]) };
}
