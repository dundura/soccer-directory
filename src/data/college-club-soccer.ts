/** College club soccer guide (NIRSA club soccer, MyGuestPlayers pillar, Neil 2026-12-24).
 *  The article itself is a "Guest Play" blog_posts row (Downloads/To Do/198. College club soccer/article.html),
 *  added with that folder's publish script once Neil OKs it. This file holds the art and crest paths. */
export const CLUB_SOCCER_PILLAR = "college-club-soccer-guide-2026-27";
export const CLUB_SOCCER_PILLAR_PATH = `/blog/${CLUB_SOCCER_PILLAR}`;

const DIR = "/blog-club-soccer";

/** Neil's ChatGPT art (pack 192, set 158): titled 1600x900 hero + 1200x630 share card. */
export const CLUB_SOCCER_ART = {
  hero: `${DIR}/club-soccer-hero.jpg`,
  social: `${DIR}/club-soccer-social.jpg`,
};

/** The 31 school crests in the guide's table (white-backed 200x200 webp, new names so no CDN cache clash). */
export const CLUB_SOCCER_CRESTS = [
  "boston-college", "byu", "cal-poly", "cincinnati", "colorado", "colorado-state", "cornell", "delaware",
  "florida", "georgia-tech", "illinois", "kansas", "michigan", "michigan-state", "minnesota", "north-carolina",
  "ohio-state", "oregon", "penn-state", "san-diego-state", "texas-aandm", "texas", "texas-tech", "uc-davis",
  "uc-santa-barbara", "ucla", "uconn", "vanderbilt", "virginia", "virginia-tech", "wisconsin",
] as const;
export const clubSoccerCrest = (key: (typeof CLUB_SOCCER_CRESTS)[number]) => `${DIR}/crests/${key}-club.webp`;

/** Page hero: Neil's titled header on the pillar, else null (the DB cover is used). */
export function clubSoccerHero(slug: string): string | null {
  return slug === CLUB_SOCCER_PILLAR ? CLUB_SOCCER_ART.hero : null;
}

export function clubSoccerSocial(slug: string, origin: string): { url: string; width: number; height: number } | null {
  return slug === CLUB_SOCCER_PILLAR ? { url: `${origin}${CLUB_SOCCER_ART.social}`, width: 1200, height: 630 } : null;
}
