// Neil's 99 reference-guide banners (ChatGPT pack 192, 2026-12-24): every guide's art now carries the
// title plus a small crest/logo row. Neil's rule: a page hero shows the titled art. CloudFront caches
// for a year, so the new files have new names (-v2) next to the old ones.
const CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog";

export type TitledArt = { src: string; w960: string; social: string; alt: string; w?: number; h?: number };

function cf(dir: string, name: string, alt: string): TitledArt {
  return { src: `${CDN}/${dir}/${name}.jpg`, w960: `${CDN}/${dir}/${name}-960.jpg`, social: `${CDN}/${dir}/${name}-social.jpg`, alt };
}

/** Titled hero art for the pillar posts with a search hero (shown whole, the search on a band under it). */
export const PILLAR_ART = {
  mls: cf("mls-academies-guide-guest-play-2026-27", "mls-academies-hero-v2", "Best MLS academies ranked 2026-27"),
  ecnlGirls: cf("ecnl-girls-clubs-list-rankings-2026-27", "ecnl-girls-clubs-v2", "ECNL girls clubs: full list + rankings 2026-27"),
  ecnlBoys: cf("ecnl-boys-clubs-list-rankings-2026-27", "ecnl-boys-clubs-v2", "ECNL boys clubs: full list + rankings 2026-27"),
  world: cf("worlds-top-football-academies-2026-27/v2", "worlds-top-football-academies-v2", "World's top football academies 2026-27 guide"),
  worldRanking: cf("best-football-academies-world-ranked-2026-27/v2", "best-football-academies-ranked-v2", "Top 50 football academies ranked 2026-27"),
  ga: cf("girls-academy-clubs-list-rankings-2026-27", "girls-academy-clubs-v2", "Girls Academy clubs 2026-27 list + rankings"),
  // College soccer in Canada (pack 192, set 154): the titled art is the 1200x630 card, used as hero and share card.
  canada: { src: "/blog-canada/college-soccer-in-canada-v2.jpg", w960: "/blog-canada/college-soccer-in-canada-v2-960.jpg", social: "/blog-canada/college-soccer-in-canada-v2.jpg", alt: "College soccer in Canada 2026-27", w: 1200, h: 630 },
  hbcu: { src: "/hbcu-art/hbcu-soccer-programs-v2.jpg", w960: "/hbcu-art/hbcu-soccer-programs-v2-960.jpg", social: "/hbcu-art/hbcu-soccer-programs-v2-social.jpg", alt: "HBCU soccer: every program 2026-27" },
  tournaments: { src: "/blog-tournaments/tournaments-hero-v2.jpg", w960: "/blog-tournaments/tournaments-hero-v2-960.jpg", social: "/blog-tournaments/tournaments-social-v2.jpg", alt: "Youth soccer tournaments: every major event 2026-27" },
} satisfies Record<string, TitledArt>;

/** 1200x630 share cards for guides whose hero is the DB cover (the 1600x900 titled art). */
const GUIDE_SOCIAL: Record<string, string> = {
  "ecnl-levels-explained-guest-play-2026-27": `${CDN}/ecnl-levels-explained-guest-play-2026-27/01-ecnl-guide-v2-social.jpg`,
  "ga-vs-aspire-vs-ecnl-guest-play-2026-27": `${CDN}/ga-vs-aspire-vs-ecnl-guest-play-2026-27/03-ga-vs-aspire-vs-ecnl-v2-social.jpg`,
  "mls-next-homegrown-vs-academy-guest-play-2026-27": `${CDN}/mls-next-homegrown-vs-academy-guest-play-2026-27/04-mls-next-v2-social.jpg`,
};
export function guideSocialImage(slug: string): { url: string; width: number; height: number } | null {
  const url = GUIDE_SOCIAL[slug];
  return url ? { url, width: 1200, height: 630 } : null;
}
