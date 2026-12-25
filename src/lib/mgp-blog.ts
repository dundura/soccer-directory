/** Blog posts in this category are MyGuestPlayers articles (myguestplayers.com/blog), not Soccer Near Me ones (Neil 2026-12-17). */
export const MGP_BLOG_CATEGORY = "Guest Play";

/**
 * Old Soccer Near Me posts replaced by MyGuestPlayers guides. Their rows stay in blog_posts, but they
 * 301 to the guide (src/proxy.ts, on every host) and are left out of blog lists and sitemaps.
 * - 2026-12-23: two retired posts (also in next.config.ts).
 * - 2026-12-25 (SNM merged into MGP): the short Soccer Near Me summaries of MyGuestPlayers guides. After the
 *   merge they would be a second copy of the guide on the same site, so the guide's URL is kept.
 */
export const RETIRED_SNM_BLOG_REDIRECTS: Record<string, string> = {
  "n1-league-explained-for-parents": "https://myguestplayers.com/blog/national-1-league-explained-guest-play-2026-27",
  "youth-soccer-levels-of-competition-pyramid-explained": "https://myguestplayers.com/blog/youth-soccer-levels-of-competition-guest-play-2026-27",
  "hbcu-soccer-guide-all-programs-2026": "https://myguestplayers.com/blog/hbcu-soccer-programs-2026-27",
  "ecnl-levels-how-to-pick-the-right-club": "https://myguestplayers.com/blog/ecnl-levels-explained-guest-play-2026-27",
  "mls-academies-how-to-find-the-right-fit": "https://myguestplayers.com/blog/mls-academies-guide-guest-play-2026-27",
  "can-us-player-join-top-european-academy": "https://myguestplayers.com/blog/worlds-top-football-academies-2026-27",
  "youth-soccer-tournaments-how-to-choose-2026-27": "https://myguestplayers.com/blog/youth-soccer-tournaments-2026-27",
  "college-soccer-odds-scholarships-2026-27": "https://myguestplayers.com/blog/college-soccer-guide-2026-27",
  "girls-academy-clubs-2026-27-what-parents-need-to-know": "https://myguestplayers.com/blog/girls-academy-clubs-list-rankings-2026-27",
  "independent-mls-next-clubs-best-non-mls-academies-2026-27": "https://myguestplayers.com/blog/best-independent-mls-next-academies-2026-27",
  "how-to-choose-a-youth-soccer-camp-2026-27": "https://myguestplayers.com/blog/youth-soccer-camps-2026-27",
  "odp-soccer-tryouts-by-state-2026-27": "https://myguestplayers.com/blog/odp-soccer-state-by-state-guide-2026-27",
  "what-happened-to-npl-soccer-2026-27": "https://myguestplayers.com/blog/npl-soccer-leagues-clubs-2026-27",
  "college-soccer-canada-u-sports-ccaa": "https://myguestplayers.com/blog/college-soccer-in-canada-2026-27",
  "college-club-soccer-2026-27": "https://myguestplayers.com/blog/college-club-soccer-guide-2026-27",
  "new-to-america-youth-soccer-parent-guide": "https://myguestplayers.com/blog/moving-to-america-youth-soccer-guide",
};
