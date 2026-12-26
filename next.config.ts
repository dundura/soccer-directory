import type { NextConfig } from "next";

// Soccer Near Me merged into MyGuestPlayers (2026-12-25): soccer-near-me.com pages 301 to myguestplayers.com
// (src/proxy.ts), so every page now renders in the MyGuestPlayers look. Vercel preview URLs (*.vercel.app)
// behave like myguestplayers.com too, so a preview shows the merged site as it will go live.
const MGP_HOST = "(?:(?:www\\.)?myguestplayers\\.com|.+\\.vercel\\.app)";
const VERCEL_PREVIEW_HOST = ".+\\.vercel\\.app";

const nextConfig: NextConfig = {
  // Best-fit list PDF (headless Chromium on Vercel): keep these out of the bundler.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    // The confirm page sends the list email with its PDF: fonts + the Chromium binary pack.
    "/mgp/best-fit/confirm": ["./src/data/best-fit/pdf/**/*", "./node_modules/@sparticuz/chromium/bin/**/*"],
    "/api/best-fit/pdf": ["./src/data/best-fit/pdf/**/*", "./node_modules/@sparticuz/chromium/bin/**/*"],
    "/rankings/teams/[id]": ["./src/data/rankings/**/*"],
    "/api/rankings/national": ["./src/data/rankings/national/**/*"],
    "/mgp/blog": ["./src/content/mgp-blog/**/*"],
    "/mgp/promotion-and-relegation/read": ["./src/content/prorel/**/*"],
    // The pro/rel ebook PDFs, gated (not in public/): src/lib/mgp-guide/prorel/access.ts.
    "/api/mgp-guide/file/[f]": ["./private/prorel/**/*"],
    "/mgp/blog/[slug]": ["./src/content/mgp-blog/**/*"],
    "/mgp/sitemap.xml": ["./src/content/mgp-blog/**/*"],
    // Club search reads the state club import when it is merged (no-op until then).
    "/mgp/clubs": ["./src/data/state-clubs/**/*"],
    "/mgp/top-soccer-clubs": ["./src/data/rankings/national/**/*", "./src/data/rankings/teams/**/*", "./src/data/state-clubs/**/*"],
  },
  // myguestplayers.com: its MyGuestPlayers routes are rewritten into app/mgp/*, which has
  // its own metadata (title, canonical, favicon, OG) and no Soccer Near Me header/footer.
  // Every rule is gated on the host, so soccer-near-me.com requests never match.
  async rewrites() {
    const onMgp = [{ type: "host" as const, value: MGP_HOST }];
    return {
      beforeFiles: [
        { source: "/", has: onMgp, destination: "/mgp" },
        { source: "/guest-play/:path*", has: onMgp, destination: "/mgp/guest-play/:path*" },
        { source: "/players/:slug((?!highlights$)[^/]+)", has: onMgp, destination: "/mgp/players/:slug" },
        { source: "/contact/:type/:slug", has: onMgp, destination: "/mgp/contact/:type/:slug" },
        { source: "/dashboard", has: onMgp, destination: "/mgp/dashboard" },
        { source: "/quick-posts", has: onMgp, destination: "/mgp/quick-posts" },
        { source: "/browse", has: onMgp, destination: "/mgp/browse" },
        { source: "/tryouts", has: onMgp, destination: "/mgp/tryouts" },
        { source: "/tryouts/:slug", has: onMgp, destination: "/mgp/tryouts/:slug" },
        { source: "/blog", has: onMgp, destination: "/mgp/blog" },
        { source: "/blog/:slug", has: onMgp, destination: "/mgp/blog/:slug" },
        // ECNL club profile pages (Neil 2026-12-24): /ecnl/girls/<club>, /ecnl/boys/<club> (+ /card share image).
        { source: "/ecnl/:side(girls|boys)/:club/:rest*", has: onMgp, destination: "/mgp/ecnl/:side/:club/:rest*" },
        // Canadian college soccer program pages (Neil 2026-12-24): /canada-college-soccer/<school>.
        { source: "/canada-college-soccer/:school", has: onMgp, destination: "/mgp/canada-college-soccer/:school" },
        // HBCU soccer program pages (Neil 2026-12-24): /hbcu-soccer/<school>.
        { source: "/hbcu-soccer/:school", has: onMgp, destination: "/mgp/hbcu-soccer/:school" },
        // NPL league pages (Neil 2026-12-24): /npl/<league>; /npl opens the pillar.
        { source: "/npl/:league", has: onMgp, destination: "/mgp/npl/:league" },
        // Youth soccer tournament pages (Neil 2026-12-24): /youth-tournaments/<slug> (+ /card share image).
        // (/tournaments on myguestplayers.com already shows the Soccer Near Me tournament listings.)
        { source: "/youth-tournaments/:slug/:rest*", has: onMgp, destination: "/mgp/youth-tournaments/:slug/:rest*" },
        // Youth soccer camp pages (Neil 2026-12-24): /youth-soccer-camps/<slug> (+ /card share image).
        { source: "/youth-soccer-camps/:slug/:rest*", has: onMgp, destination: "/mgp/youth-soccer-camps/:slug/:rest*" },
        // Girls Academy club profile pages (Neil 2026-12-24): /girls-academy/<club> (+ /card share image).
        { source: "/girls-academy/:club/:rest*", has: onMgp, destination: "/mgp/girls-academy/:club/:rest*" },
        // Independent MLS NEXT academy profiles (157, 2026-12-24): /mls-next/<club>.
        { source: "/mls-next/:club", has: onMgp, destination: "/mgp/mls-next/:club" },
        // "Find my best fit" results + confirm pages (Neil 2026-12-24).
        { source: "/best-fit", has: onMgp, destination: "/mgp/best-fit" },
        { source: "/best-fit/confirm", has: onMgp, destination: "/mgp/best-fit/confirm" },
        { source: "/best-fit/list", has: onMgp, destination: "/mgp/best-fit/list" },
        // Coach note to copy (best-fit follow-up email 2, Neil 2026-12-25).
        { source: "/coach-note", has: onMgp, destination: "/mgp/coach-note" },
        { source: "/college-coach-email", has: onMgp, destination: "/mgp/college-coach-email" },
        // Club search (Neil 2026-12-24): one search on MyGuestPlayers; soccer-near-me.com/clubs keeps its own listings page.
        { source: "/clubs", has: onMgp, destination: "/mgp/clubs" },
        // Menu hub pages, one per menu group (Neil 2026-12-25, top 3 and more; links in src/lib/mgp-nav.ts).
        { source: "/tournaments-and-camps", has: onMgp, destination: "/mgp/tournaments-and-camps" },
        { source: "/clubs-and-teams", has: onMgp, destination: "/mgp/clubs-and-teams" },
        { source: "/college", has: onMgp, destination: "/mgp/college" },
        { source: "/rankings/all", has: onMgp, destination: "/mgp/rankings-hub" },
        { source: "/resources", has: onMgp, destination: "/mgp/resources" },
        // Top soccer clubs by state + region, one reference page (Neil 2026-12-25; the ebook emails link here).
        { source: "/top-soccer-clubs", has: onMgp, destination: "/mgp/top-soccer-clubs" },
        { source: "/promotion-and-relegation", has: onMgp, destination: "/mgp/promotion-and-relegation" },
        { source: "/promotion-and-relegation/read", has: onMgp, destination: "/mgp/promotion-and-relegation/read" },
        // State club guide landing pages, one per published state (Neil 2026-12-25; src/lib/mgp-guide/club/landing.ts).
        { source: "/club-guide/:state", has: onMgp, destination: "/mgp/club-guide/:state" },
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
      // The pro/rel ebook PDFs left public/ (Neil 2026-12-25: opening the book needs a sign-up + the right email).
      // Old direct links go to the sign-up page; subscribers' emails carry gated links (/api/mgp-guide/file/...).
      { source: "/guides/prorel/:file(prorel-guide\\.pdf|prorel-summary\\.pdf|prorel-faq\\.pdf)", destination: "/promotion-and-relegation", permanent: false },
      // Neil 2026-12-26: people type the page with ".com" on the end - send them to the page.
      { source: "/promotion-and-relegation.com", destination: "/promotion-and-relegation", permanent: true },
      { source: "/shop/:slug", destination: "/gear/:slug", permanent: true },
      { source: "/services/soccer-dad", destination: "/books-and-authors/soccer-dad", permanent: true },
      // Retired index pages (2026-12-16). Individual posts/profiles and the post form stay.
      { source: "/guest-play/posts", destination: "/guest-play", permanent: true },
      { source: "/players", destination: "/guest-play", permanent: true },
      // Guest play lives on MyGuestPlayers now (Neil 2026-12-19): the soccer-near-me.com board goes there.
      // Permanent since the merge (2026-12-25); single posts/forms on /guest-play/* are unchanged.
      { source: "/guest-play", missing: [{ type: "host", value: MGP_HOST }], destination: "https://myguestplayers.com/", permanent: true },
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
      // Quick Posts are on the board now (Neil 2026-12-25): the old list page goes to Find opportunities.
      // Single Quick Post pages (/quick-posts/:id) and the form (/quick-posts/new) are unchanged.
      { source: "/quick-posts", destination: "/browse?tab=teams", statusCode: 301 },
      // /browse only exists on myguestplayers.com.
      { source: "/browse", missing: [{ type: "host", value: MGP_HOST }], destination: "https://myguestplayers.com/browse", permanent: true },
      // Old Soccer Near Me posts replaced by MyGuestPlayers guides (Neil 2026-12-23). Rows stay in blog_posts,
      // hidden from lists/sitemaps via RETIRED_SNM_BLOG_REDIRECTS in src/lib/mgp-blog.ts (keep both in sync).
      { source: "/blog/n1-league-explained-for-parents", missing: [{ type: "host", value: MGP_HOST }], destination: "https://myguestplayers.com/blog/national-1-league-explained-guest-play-2026-27", permanent: true },
      { source: "/blog/youth-soccer-levels-of-competition-pyramid-explained", missing: [{ type: "host", value: MGP_HOST }], destination: "https://myguestplayers.com/blog/youth-soccer-levels-of-competition-guest-play-2026-27", permanent: true },
      // ECNL club profiles live on MyGuestPlayers; /ecnl/girls and /ecnl/boys open the ranking pillars.
      { source: "/ecnl/:path*", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/ecnl/:path*", permanent: true },
      // HBCU soccer program pages live on MyGuestPlayers; /hbcu-soccer opens the pillar.
      { source: "/hbcu-soccer/:path*", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/hbcu-soccer/:path*", permanent: true },
      { source: "/hbcu-soccer", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/hbcu-soccer-programs-2026-27", permanent: false },
      { source: "/npl", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/npl-soccer-leagues-clubs-2026-27", permanent: false },
      { source: "/ecnl/girls", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/ecnl-girls-clubs-list-rankings-2026-27", permanent: false },
      { source: "/ecnl/boys", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/ecnl-boys-clubs-list-rankings-2026-27", permanent: false },
      // Canadian college soccer pages live on MyGuestPlayers; the bare folder opens the pillar.
      { source: "/canada-college-soccer/:path+", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/canada-college-soccer/:path+", permanent: true },
      { source: "/canada-college-soccer", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/college-soccer-in-canada-2026-27", permanent: false },
      // Youth tournament pages live on MyGuestPlayers; /youth-tournaments opens the pillar list.
      { source: "/youth-tournaments/:path*", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/youth-tournaments/:path*", permanent: true },
      { source: "/youth-tournaments", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/youth-soccer-tournaments-2026-27", permanent: false },
      // Youth soccer camp pages live on MyGuestPlayers; /youth-soccer-camps opens the pillar guide.
      { source: "/youth-soccer-camps/:path*", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/youth-soccer-camps/:path*", permanent: true },
      { source: "/youth-soccer-camps", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/youth-soccer-camps-2026-27", permanent: false },
      { source: "/us-soccer-pyramid", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/us-soccer-pyramid-explained-2026-27", permanent: false },
      { source: "/college-club-soccer", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/college-club-soccer-guide-2026-27", permanent: false },
      // Girls Academy club profiles live on MyGuestPlayers; /girls-academy opens the GA clubs pillar.
      { source: "/girls-academy/:path*", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/girls-academy/:path*", permanent: true },
      { source: "/girls-academy", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/girls-academy-clubs-list-rankings-2026-27", permanent: false },
      // Independent MLS NEXT academy profiles live on MyGuestPlayers; /mls-next opens the ranking pillar.
      { source: "/mls-next/:path*", missing: [{ type: "host", value: MGP_HOST }, { type: "host", value: VERCEL_PREVIEW_HOST }], destination: "https://myguestplayers.com/mls-next/:path*", permanent: true },
      { source: "/mls-next", has: [{ type: "host", value: MGP_HOST }], destination: "/blog/best-independent-mls-next-academies-2026-27", permanent: false },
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
