// State club guide landing pages: myguestplayers.com/club-guide/<state-slug> (Neil 2026-12-25, weekly rollout).
// One permanent sign-up page per state from one template (src/app/mgp/club-guide/[state]); one new state a week,
// starting with North Carolina. A state's page is live only when its slug is in PUBLISHED_GUIDE_STATES; every other
// state URL is a 404. Published states stay live.
//
// TO PUBLISH NEXT WEEK'S STATE: add its slug (as in the PDF file names, e.g. "south-carolina") to
// PUBLISHED_GUIDE_STATES. That's all. Optional, in GUIDE_LANDINGS: `areas` (the "Clubs by area, including ..." bullet),
// `ogImage` (the Facebook image, 1200x630, from ChatGPT; put it in public/guides/club-guide/), `cover`, `hero`.
// Without them the page uses the state's PDF cover for the cover and share image, the shared game photo, and an
// "areas" bullet without names.
//
// The sitewide Find Your Club popup stays off until every state is published (ALL_GUIDE_STATES_PUBLISHED).
// Pure data (client-safe).
import { clubStateSlug } from "./sequence";
import { STATE_GUIDE_NAMES } from "./state-pdfs";

export const PUBLISHED_GUIDE_STATES: readonly string[] = [
  "north-carolina", // week 1, 2026-12-25
];

export type GuideLanding = { areas?: string; ogImage?: string; cover?: string; hero?: string };

export const GUIDE_LANDINGS: Record<string, GuideLanding> = {
  "north-carolina": {
    areas: "the Triangle and Charlotte",
    ogImage: "/guides/club-guide/north-carolina-facebook.jpg",
    cover: "/guides/club-guide/north-carolina-cover.webp",
    hero: "/guides/club-guide/north-carolina-hero.webp", // numbered match kits (ChatGPT update, 2026-12-25)
  },
};

const ALL_SLUGS = STATE_GUIDE_NAMES.map((n) => clubStateSlug(n));
const NAME = new Map<string, string>(STATE_GUIDE_NAMES.map((n) => [clubStateSlug(n), n]));

/** True once all 50 states + DC are published: then the sitewide popup (with its state field) turns on. */
export const ALL_GUIDE_STATES_PUBLISHED = ALL_SLUGS.every((s) => PUBLISHED_GUIDE_STATES.includes(s));

export type LandingState = { slug: string; name: string; areas: string | null; cover: string; coverW: number; coverH: number; hero: string; ogImage: string; ogW: number; ogH: number };

/** The published state's page data, or null (unknown or not yet published -> 404). */
export function landingState(slug: string | null | undefined): LandingState | null {
  const s = String(slug ?? "").toLowerCase();
  const name = NAME.get(s);
  if (!name || !PUBLISHED_GUIDE_STATES.includes(s)) return null;
  const o = GUIDE_LANDINGS[s] ?? {};
  const cover = o.cover ?? `/guides/find-your-club/covers/${s}.webp`;
  const [coverW, coverH] = o.cover ? [480, 626] : [440, 569];
  return {
    slug: s, name, areas: o.areas ?? null, cover, coverW, coverH,
    hero: o.hero ?? "/guides/club-guide/hero-game.webp",
    ogImage: o.ogImage ?? cover,
    ...(o.ogImage ? { ogW: 1200, ogH: 630 } : { ogW: coverW, ogH: coverH }),
  };
}

export const landingPath = (slug: string) => `/club-guide/${slug}`;
