/** Blog posts in this category are MyGuestPlayers articles (myguestplayers.com/blog), not Soccer Near Me ones (Neil 2026-12-17). */
export const MGP_BLOG_CATEGORY = "Guest Play";

/**
 * Old Soccer Near Me posts replaced by MyGuestPlayers guides (Neil 2026-12-23). Their rows stay in
 * blog_posts, but they 308 to the guide (next.config.ts redirects) and are left out of blog lists and sitemaps.
 * Keep in sync with the matching entries in next.config.ts.
 */
export const RETIRED_SNM_BLOG_REDIRECTS: Record<string, string> = {
  "n1-league-explained-for-parents": "https://myguestplayers.com/blog/national-1-league-explained-guest-play-2026-27",
  "youth-soccer-levels-of-competition-pyramid-explained": "https://myguestplayers.com/blog/youth-soccer-levels-of-competition-guest-play-2026-27",
};
