// The 30 MLS academy guides on MyGuestPlayers, in the pillar post's rank order (2026-27 ranking).
// Used by the academy hero + search on the pillar post and the compact search on each guide
// (Neil 2026-12-23). Crests are hosted on CloudFront next to the pillar's images.
export const MLS_PILLAR_SLUG = "mls-academies-guide-guest-play-2026-27";
export const MLS_RANKING_ID = "best-mls-academies-2026-27-the-full-ranking";
const CDN = `https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog/${MLS_PILLAR_SLUG}`;
export const MLS_HERO_BG = {
  wide: `${CDN}/mls-academy-hero-bg.jpg`,
  w960: `${CDN}/mls-academy-hero-bg-960.jpg`,
  phone: `${CDN}/mls-academy-hero-bg-phone.jpg`,
};

export type MlsAcademy = { rank: number; club: string; name: string; slug: string; crest: string };

const LIST: [string, string][] = [
  ["real-salt-lake", "Real Salt Lake"],
  ["philadelphia-union", "Philadelphia Union"],
  ["atlanta-united", "Atlanta United"],
  ["orlando-city", "Orlando City"],
  ["inter-miami", "Inter Miami"],
  ["la-galaxy", "LA Galaxy"],
  ["fc-dallas", "FC Dallas"],
  ["columbus-crew", "Columbus Crew"],
  ["nycfc", "NYCFC"],
  ["fc-cincinnati", "FC Cincinnati"],
  ["cf-montreal", "CF Montréal"],
  ["new-york-red-bulls", "New York Red Bulls"],
  ["chicago-fire", "Chicago Fire"],
  ["toronto-fc", "Toronto FC"],
  ["st-louis-city", "St. Louis CITY SC"],
  ["sporting-kc", "Sporting Kansas City"],
  ["vancouver-whitecaps", "Vancouver Whitecaps"],
  ["charlotte-fc", "Charlotte FC"],
  ["colorado-rapids", "Colorado Rapids"],
  ["dc-united", "D.C. United"],
  ["nashville-sc", "Nashville SC"],
  ["lafc", "LAFC"],
  ["houston-dynamo", "Houston Dynamo"],
  ["san-jose-earthquakes", "San Jose Earthquakes"],
  ["new-england-revolution", "New England Revolution"],
  ["seattle-sounders", "Seattle Sounders"],
  ["austin-fc", "Austin FC"],
  ["minnesota-united", "Minnesota United"],
  ["portland-timbers", "Portland Timbers"],
  ["san-diego-fc", "San Diego FC"],
];

export const MLS_ACADEMIES: MlsAcademy[] = LIST.map(([club, name], i) => ({
  rank: i + 1,
  club,
  name,
  slug: `${club}-academy-guest-play-2026-27`,
  crest: `${CDN}/crests/${club}.${club === "columbus-crew" ? "png" : "svg"}`,
}));

/** "pillar" for the ranking post, "guide" for one of the 30 club guides, otherwise null. */
export function mlsAcademyMode(slug: string): "pillar" | "guide" | null {
  if (slug === MLS_PILLAR_SLUG) return "pillar";
  return MLS_ACADEMIES.some((a) => a.slug === slug) ? "guide" : null;
}

/** Share preview (og/twitter, 1200x630) for the pillar and the 30 guides (Neil 2026-12-24): the
 *  ChatGPT club header's -social.jpg, and the stadium hero for the pillar. */
export function mlsSocialImage(slug: string): { url: string; width: number; height: number } | null {
  const mode = mlsAcademyMode(slug);
  if (mode === "pillar") return { url: `${CDN}/mls-academies-hero-v2-social.jpg`, width: 1200, height: 630 };
  if (mode === "guide") {
    const club = slug.replace(/-academy-guest-play-2026-27$/, "");
    return { url: `https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog/${slug}/${club}-social.jpg`, width: 1200, height: 630 };
  }
  return null;
}
