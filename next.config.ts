import type { NextConfig } from "next";

const MGP_HOST = "(?:www\\.)?myguestplayers\\.com";
const VERCEL_PREVIEW_HOST = ".+\\.vercel\\.app";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/rankings/teams/[id]": ["./src/data/rankings/**/*"],
    "/api/rankings/national": ["./src/data/rankings/national/**/*"],
    "/mgp/blog": ["./src/content/mgp-blog/**/*"],
    "/mgp/blog/[slug]": ["./src/content/mgp-blog/**/*"],
    "/mgp/sitemap.xml": ["./src/content/mgp-blog/**/*"],
  },
  // myguestplayers.com: its MyGuestPlayers routes are rewritten into app/mgp/*, which has
  // its own metadata (title, canonical, favicon, OG) and no Soccer Near Me header/footer.
  // Every rule is gated on the host, so soccer-near-me.com requests never match.
  async rewrites() {
    const onMgp = [{ type: "host" as const, value: MGP_HOST }];
    const findTeamTabs: [string, string][] = [
      ["guest-play", "/mgp/find-a-team/guest-play"], ["tryouts", "/mgp/tryouts"], ["tournaments", "/mgp/tournaments"], ["futsal", "/mgp/futsal"],
    ];
    return {
      beforeFiles: [
        { source: "/", has: onMgp, destination: "/mgp" },
        { source: "/guest-play/:path*", has: onMgp, destination: "/mgp/guest-play/:path*" },
        { source: "/players/:slug((?!highlights$)[^/]+)", has: onMgp, destination: "/mgp/players/:slug" },
        { source: "/contact/:type/:slug", has: onMgp, destination: "/mgp/contact/:type/:slug" },
        { source: "/dashboard", has: onMgp, destination: "/mgp/dashboard" },
        { source: "/quick-posts", has: onMgp, destination: "/mgp/quick-posts" },
        { source: "/browse", has: onMgp, destination: "/mgp/browse" },
        // "Find a team" (Neil 2026-12-22): one page, tab in the URL. ?type= opens that tab's page;
        // /tryouts, /tournaments and /futsal redirect here (see redirects). Single pages are unchanged.
        ...findTeamTabs.map(([type, dest]) => ({ source: "/find-a-team", has: [...onMgp, { type: "query" as const, key: "type", value: type }], destination: dest })),
        { source: "/find-a-team", has: onMgp, destination: "/mgp/find-a-team" },
        // Same tabs on preview URLs (/mgp/* opens directly on *.vercel.app).
        ...findTeamTabs.map(([type, dest]) => ({ source: "/mgp/find-a-team", has: [{ type: "query" as const, key: "type", value: type }], destination: dest })),
        { source: "/tryouts/:slug", has: onMgp, destination: "/mgp/tryouts/:slug" },
        { source: "/tournaments/:slug", has: onMgp, destination: "/mgp/tournaments/:slug" },
        { source: "/blog", has: onMgp, destination: "/mgp/blog" },
        { source: "/blog/:slug", has: onMgp, destination: "/mgp/blog/:slug" },
        { source: "/articles", has: onMgp, destination: "/mgp/articles" },
        { source: "/articles/:slug", has: onMgp, destination: "/mgp/articles/:slug" },
        { source: "/sitemap.xml", has: onMgp, destination: "/mgp/sitemap.xml" },
        { source: "/robots.txt", has: onMgp, destination: "/mgp/robots.txt" },
        { source: "/quick-posts/:path*", has: onMgp, destination: "/mgp/quick-posts/:path*" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/shop/:slug", destination: "/gear/:slug", permanent: true },
      { source: "/services/soccer-dad", destination: "/books-and-authors/soccer-dad", permanent: true },
      // Retired index pages (2026-12-16). Individual posts/profiles and the post form stay.
      { source: "/guest-play/posts", destination: "/guest-play", permanent: true },
      { source: "/players", destination: "/guest-play", permanent: true },
      // Guest play lives on MyGuestPlayers now (Neil 2026-12-19): the soccer-near-me.com board goes there.
      // Temporary (307) for now so it can be undone; single posts/forms on /guest-play/* are unchanged.
      { source: "/guest-play", missing: [{ type: "host", value: MGP_HOST }], destination: "https://myguestplayers.com/", permanent: false },
      // app/mgp is internal (the rewrite target for myguestplayers.com); never a public URL.
      // MyGuestPlayers "Find players" / "Find opportunities" board views moved to /browse
      // (2026-12-16). Next keeps the rest of the query (state, age, gender ...) on redirect.
      { source: "/guest-play", has: [{ type: "host", value: MGP_HOST }, { type: "query", key: "view", value: "players" }], destination: "/browse?tab=players", permanent: true },
      { source: "/guest-play", has: [{ type: "host", value: MGP_HOST }, { type: "query", key: "view", value: "teams" }], destination: "/browse?tab=teams", permanent: true },
      { source: "/", has: [{ type: "host", value: MGP_HOST }, { type: "query", key: "view", value: "players" }], destination: "/browse?tab=players", permanent: true },
      { source: "/", has: [{ type: "host", value: MGP_HOST }, { type: "query", key: "view", value: "teams" }], destination: "/browse?tab=teams", permanent: true },
      // myguestplayers.com/guest-play was the same board as / (duplicate page): one URL now, 301 with the
      // query kept (?alerts=, ?follow=). /guest-play/[slug] and /guest-play/posts/* are untouched (Neil, 2026-12-17).
      { source: "/guest-play", has: [{ type: "host", value: MGP_HOST }], destination: "/", statusCode: 301 },
      // Tryouts, Tournaments and Futsal are tabs of "Find a team" now (Neil 2026-12-22). Temporary so it can be undone.
      { source: "/tryouts", has: [{ type: "host", value: MGP_HOST }], destination: "/find-a-team?type=tryouts", permanent: false },
      { source: "/tournaments", has: [{ type: "host", value: MGP_HOST }], destination: "/find-a-team?type=tournaments", permanent: false },
      { source: "/futsal", has: [{ type: "host", value: MGP_HOST }], destination: "/find-a-team?type=futsal", permanent: false },
      // /browse only exists on myguestplayers.com.
      { source: "/browse", missing: [{ type: "host", value: MGP_HOST }], destination: "https://myguestplayers.com/browse", permanent: true },
      // MyGuestPlayers training-apps article renamed to 2027 (Neil, 2026-12-17).
      { source: "/blog/best-soccer-training-apps-2026", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/best-soccer-training-apps-2027", permanent: true },
      // Vercel preview URLs (*.vercel.app) may open /mgp/* directly so MyGuestPlayers pages can be
      // checked before release (the myguestplayers.com host rewrite can't reach a preview URL).
      // The production domains are not *.vercel.app, so they still redirect.
      { source: "/mgp", missing: [{ type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/", permanent: true },
      { source: "/mgp/:path*", missing: [{ type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
