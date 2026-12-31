// State club guide landing pages: myguestplayers.com/club-guide/<state-slug> (Neil 2026-12-25, weekly rollout).
// One permanent sign-up page per state from one template (src/app/mgp/club-guide/[state]); one new state a week,
// starting with North Carolina. A state's page is live only when its slug is in PUBLISHED_GUIDE_STATES; every other
// state URL is a 404. Published states stay live.
//
// TO PUBLISH NEXT WEEK'S STATE: add its slug (as in the PDF file names, e.g. "south-carolina") to
// PUBLISHED_GUIDE_STATES. That's all. Optional, in GUIDE_LANDINGS: `areas` (the "Clubs by area, including ..." bullet),
// `ogImage` (the Facebook image, 1200x630, from ChatGPT; put it in public/guides/club-guide/), `cover`, `hero`,
// `crests` (the club crest row under the headline; files in public/guides/club-guide/crests/).
// Without them the page uses the state's PDF cover for the cover and share image, the shared game photo, and an
// "areas" bullet without names.
//
// The sitewide Find Your Club popup stays off until every state is published (ALL_GUIDE_STATES_PUBLISHED).
// Pure data (client-safe).
import { clubStateSlug } from "./sequence";
import { STATE_GUIDE_NAMES } from "./state-pdfs";

export const PUBLISHED_GUIDE_STATES: readonly string[] = [
  "north-carolina", // week 1, 2026-12-25
  "south-carolina", // week 2, 2026-12-28 (Neil)
];

/** A club crest in the hero row (display order only, unnumbered). `tight`: the crest fills its round badge (less padding). */
export type GuideCrest = { src: string; alt: string; tight?: boolean };
/** `accent`: the color of the state name in the hero headline (default: the guide blue). `black`: black in place of the page's navy and blues. */
export type GuideLanding = { areas?: string; ogImage?: string; cover?: string; hero?: string; crests?: GuideCrest[]; accent?: string; black?: boolean };

export const GUIDE_LANDINGS: Record<string, GuideLanding> = {
  // Week 2 (Neil 2026-12-28): PDF cover + shared game photo until ChatGPT makes the Facebook image / hero / crests.
  "south-carolina": {
    areas: "Greenville, Columbia and Charleston",
    ogImage: "/guides/club-guide/south-carolina-facebook.jpg",
    hero: "/guides/club-guide/south-carolina-hero.webp", // NC hero in garnet and black (ChatGPT, Neil 2026-12-28)
    accent: "#B41133", // garnet, brightened to read on black (USC #73000A is only 1.7:1) (Neil 2026-12-30)
    black: true, // garnet and black: no navy or light blue on this page (Neil 2026-12-30)
  },
  "north-carolina": {
    areas: "the Triangle and Charlotte",
    ogImage: "/guides/club-guide/north-carolina-facebook.jpg",
    cover: "/guides/club-guide/north-carolina-cover.webp",
    hero: "/guides/club-guide/north-carolina-hero.webp", // numbered match kits (ChatGPT update, 2026-12-25)
    // Crest row under the headline (ChatGPT pack, 2026-12-25). Display order only; the member directory still has IDF first.
    crests: [
      { src: "/guides/club-guide/crests/nc-ncfc-youth.webp", alt: "NCFC Youth", tight: true },
      { src: "/guides/club-guide/crests/nc-idf.webp", alt: "Inter Development Fútbol (IDF)" },
      { src: "/guides/club-guide/crests/nc-charlotte-soccer-academy.webp", alt: "Charlotte Soccer Academy", tight: true },
      { src: "/guides/club-guide/crests/nc-wake-fc.webp", alt: "Wake FC" },
      { src: "/guides/club-guide/crests/nc-charlotte-independence.svg", alt: "Charlotte Independence" },
      { src: "/guides/club-guide/crests/nc-nc-fusion.webp", alt: "NC Fusion" },
    ],
  },
};

const ALL_SLUGS = STATE_GUIDE_NAMES.map((n) => clubStateSlug(n));
const NAME = new Map<string, string>(STATE_GUIDE_NAMES.map((n) => [clubStateSlug(n), n]));

/** True once all 50 states + DC are published: then the sitewide popup (with its state field) turns on. */
export const ALL_GUIDE_STATES_PUBLISHED = ALL_SLUGS.every((s) => PUBLISHED_GUIDE_STATES.includes(s));

export type LandingState = { slug: string; name: string; areas: string | null; cover: string; coverW: number; coverH: number; hero: string; crests: GuideCrest[]; accent: string | null; black: boolean; ogImage: string; ogW: number; ogH: number };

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
    crests: o.crests ?? [],
    accent: o.accent ?? null, black: o.black ?? false,
    ogImage: o.ogImage ?? cover,
    ...(o.ogImage ? { ogW: 1200, ogH: 630 } : { ogW: coverW, ogH: coverH }),
  };
}

export const landingPath = (slug: string) => `/club-guide/${slug}`;
