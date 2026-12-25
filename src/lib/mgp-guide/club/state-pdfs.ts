// One "Find Your Club" PDF per state (Neil 2026-12-25: "you are supposed to do an ebook for each state"). The 50 states
// + DC, the same list as the /top-soccer-clubs page and the popup's state field (US_STATES). Built by
// scripts/build-state-club-guides.mts into public/guides/find-your-club/<state-slug>.pdf. Email 1 sends the parent's
// state PDF; no state (or an unknown one) gets the national PDF. Pure data (client-safe).
import { CLUB_GUIDE_PDF_URL, clubStateSlug } from "./sequence";

/** The 51 state names, A-Z (District of Columbia included), as on /top-soccer-clubs. */
export const STATE_GUIDE_NAMES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia",
  "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine",
  "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada",
  "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon",
  "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia",
  "Washington", "West Virginia", "Wisconsin", "Wyoming",
] as const;

export const STATE_GUIDE_BASE = "https://myguestplayers.com/guides/find-your-club";

/** slug -> state name ("north-carolina" -> "North Carolina"). */
const BY_SLUG = new Map<string, string>(STATE_GUIDE_NAMES.map((n) => [clubStateSlug(n), n]));

export const stateGuideName = (slug: string | null | undefined): string | null => (slug ? BY_SLUG.get(slug) ?? null : null);

/** The PDF for a state slug; the national PDF when there is no state or no PDF for it. */
export function clubGuidePdfUrl(slug: string | null | undefined): string {
  return slug && BY_SLUG.has(slug) ? `${STATE_GUIDE_BASE}/${slug}.pdf` : CLUB_GUIDE_PDF_URL;
}

/** public/ path of a state PDF (for the build script and the test). */
export const stateGuidePublicPath = (slug: string) => `guides/find-your-club/${slug}.pdf`;
