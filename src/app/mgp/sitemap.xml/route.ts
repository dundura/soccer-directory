// myguestplayers.com/sitemap.xml (rewritten here by host in next.config.ts). Before this the
// shared sitemap.ts answered on both hosts and listed only soccer-near-me.com URLs.
import { NAV_HUB_PATHS } from "@/lib/mgp-nav";
import { getBlogPosts, getGuestOpportunities, getGuestPosts, getPlayerProfiles, getSlugUpdatedAt } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { getLiveQuickPosts } from "@/lib/mgp-quick-posts";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { getMgpArticles } from "@/lib/mgp-blog-posts";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { getAstArticles } from "@/lib/ast-articles";
import { ECNL_SIDES, ecnlProfilePath, ecnlProfiles } from "@/data/ecnl-profiles";
import { CANADA_PROGRAMS, canadaPath } from "@/data/canada-college";
import { HBCU_SCHOOLS, hbcuPath } from "@/data/hbcu-soccer";
import { NPL_LEAGUES, nplLeaguePath } from "@/data/npl";
import { TOURNAMENTS, TOURNAMENT_UPDATED, tournamentPath } from "@/data/tournaments";
import { CAMPS, CAMP_UPDATED, campPath } from "@/data/camps";
import { GA_UPDATED, gaProfilePath, gaProfiles } from "@/data/ga-profiles";
import { INDEP_CLUBS, indepProfilePath } from "@/data/mlsnext-independent";
import directorySitemap from "@/app/sitemap";

// Soccer Near Me merged into MyGuestPlayers (2026-12-25): the directory pages (clubs, teams, trainers, camps,
// rankings, fundraisers, media, futsal, Soccer Near Me blog posts ...) join this sitemap from app/sitemap.ts.
// Guest play, players, quick posts and tryouts are listed above by MyGuestPlayers' own rules (filled and
// ended listings left out), so the directory copies of those are skipped.
const DIRECTORY_SKIP = /^\/(?:guest-play|players|quick-posts|tryouts)(?:\/|$)/;

export const revalidate = 3600; // listings join within the hour

export async function GET() {
  const articles = getMgpArticles();
  const astArticles = await getAstArticles();
  const fileSlugs = new Set(articles.map((a) => a.slug));
  const dbPosts = (await getBlogPosts().catch(() => [])).filter((p) => p.category === MGP_BLOG_CATEGORY && !fileSlugs.has(p.slug));
  // Every live listing page (Neil, 2026-12-17): the same set the board shows (open events, unfilled and
  // not-ended posts, players open to guest play), plus tryout listings and live Quick Posts.
  // Filled, ended, hidden and deleted listings are left out. /quick-posts itself redirects, so it's not listed.
  const [opps, posts, players, quick, oppDates, playerDates] = await Promise.all([
    getGuestOpportunities().catch(() => []),
    getGuestPosts().catch(() => []),
    getPlayerProfiles().catch(() => []),
    getLiveQuickPosts(500).catch(() => []),
    getSlugUpdatedAt("guest_opportunities"),
    getSlugUpdatedAt("player_profiles"),
  ]);
  const [boardItems, tryoutItems] = await Promise.all([
    buildBoardItems(opps, posts, players, { quickPosts: quick }).catch(() => []),
    buildBoardItems(opps, posts, [], { tryouts: true }).catch(() => []),
  ]);
  const postDates = new Map(posts.map((p) => [p.slug, p.updatedAt || p.createdAt]));
  const day = (v?: string | Date | null) => { if (!v) return undefined; const d = new Date(v); return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10); };
  const listingUrls = new Map<string, string | undefined>();
  for (const item of [...boardItems, ...tryoutItems]) {
    const path = item.href.split("#")[0];
    if (!path.startsWith("/") || listingUrls.has(path)) continue;
    const slug = path.split("/").pop() || "";
    const lastmod = path.startsWith("/guest-play/posts/") ? day(postDates.get(slug))
      : path.startsWith("/guest-play/") ? day(oppDates[slug])
      : path.startsWith("/players/") ? day(playerDates[slug]) : undefined;
    listingUrls.set(path, lastmod);
  }
  for (const q of quick) listingUrls.set(`/quick-posts/${q.id}`, day(q.createdAt));

  const urls: { loc: string; lastmod?: string; freq: string; pri: string }[] = [
    { loc: `${MGP_ORIGIN}/`, freq: "daily", pri: "1.0" },
    { loc: `${MGP_ORIGIN}/browse`, freq: "daily", pri: "0.9" },
    { loc: `${MGP_ORIGIN}/tryouts`, freq: "daily", pri: "0.7" },
    { loc: `${MGP_ORIGIN}/clubs`, freq: "weekly", pri: "0.8" },
    // Menu hub pages (Neil 2026-12-25)
    ...NAV_HUB_PATHS.map((p) => ({ loc: `${MGP_ORIGIN}${p}`, freq: "monthly", pri: "0.7" })),
    { loc: `${MGP_ORIGIN}/top-soccer-clubs`, freq: "weekly", pri: "0.8" },
    { loc: `${MGP_ORIGIN}/promotion-and-relegation`, freq: "monthly", pri: "0.7" },
    { loc: `${MGP_ORIGIN}/coach-note`, freq: "monthly", pri: "0.5" },
    { loc: `${MGP_ORIGIN}/college-coach-email`, freq: "monthly", pri: "0.5" },
    { loc: `${MGP_ORIGIN}/blog`, lastmod: articles[0]?.date, freq: "weekly", pri: "0.7" },
    ...articles.map((a) => ({ loc: `${MGP_ORIGIN}/blog/${a.slug}`, lastmod: a.date, freq: "monthly", pri: "0.6" })),
    // Short versions of anytime-soccer.com articles (Neil 2026-12-20)
    { loc: `${MGP_ORIGIN}/articles`, freq: "weekly", pri: "0.5" },
    ...astArticles.map((a) => ({ loc: `${MGP_ORIGIN}/articles/${a.slug}`, lastmod: a.date.slice(0, 10), freq: "monthly", pri: "0.4" })),
    ...dbPosts.map((p) => ({ loc: `${MGP_ORIGIN}/blog/${p.slug}`, freq: "monthly", pri: "0.5" })),
    // ECNL club profile pages, 121 girls + 160 boys (Neil 2026-12-24)
    ...ECNL_SIDES.flatMap((side) => ecnlProfiles(side).map((c) => ({ loc: `${MGP_ORIGIN}${ecnlProfilePath(side, c.slug)}`, lastmod: "2026-12-24", freq: "monthly", pri: "0.6" }))),
    ...CANADA_PROGRAMS.map((p) => ({ loc: `${MGP_ORIGIN}${canadaPath(p.slug)}`, lastmod: "2026-12-24", freq: "monthly", pri: "0.6" })),
    // HBCU soccer program pages (Neil 2026-12-24)
    ...HBCU_SCHOOLS.map((s) => ({ loc: `${MGP_ORIGIN}${hbcuPath(s.slug)}`, lastmod: "2026-12-24", freq: "monthly", pri: "0.6" })),
    // NPL league pages, one per former NPL member league (Neil 2026-12-24)
    ...NPL_LEAGUES.map((l) => ({ loc: `${MGP_ORIGIN}${nplLeaguePath(l.slug)}`, lastmod: "2026-12-24", freq: "monthly", pri: "0.6" })),
    // Youth soccer tournament pages (Neil 2026-12-24)
    ...TOURNAMENTS.map((t) => ({ loc: `${MGP_ORIGIN}${tournamentPath(t.s)}`, lastmod: TOURNAMENT_UPDATED, freq: "monthly", pri: "0.6" })),
    // Youth soccer camp pages (Neil 2026-12-24)
    ...CAMPS.map((c) => ({ loc: `${MGP_ORIGIN}${campPath(c.s)}`, lastmod: CAMP_UPDATED, freq: "monthly", pri: "0.6" })),
    // Girls Academy club profile pages (Neil 2026-12-24)
    ...gaProfiles().map((c) => ({ loc: `${MGP_ORIGIN}${gaProfilePath(c.slug)}`, lastmod: GA_UPDATED, freq: "monthly", pri: "0.6" })),
    // Independent MLS NEXT academy profile pages (Neil 2026-12-24)
    ...INDEP_CLUBS.map((c) => ({ loc: `${MGP_ORIGIN}${indepProfilePath(c.slug)}`, lastmod: "2026-12-24", freq: "monthly", pri: "0.6" })),
    ...[...listingUrls].map(([path, lastmod]) => ({ loc: `${MGP_ORIGIN}${path}`, lastmod, freq: "daily", pri: "0.8" })),
  ];
  const seen = new Set(urls.map((u) => u.loc.replace(/\/$/, "")));
  for (const e of await directorySitemap().catch(() => [])) {
    const path = e.url.replace(/^https?:\/\/[^/]+/, "") || "/";
    const loc = `${MGP_ORIGIN}${path}`;
    if (DIRECTORY_SKIP.test(path) || seen.has(loc.replace(/\/$/, ""))) continue;
    seen.add(loc.replace(/\/$/, ""));
    const lastmod = e.lastModified ? new Date(e.lastModified).toISOString().slice(0, 10) : undefined;
    urls.push({ loc, lastmod, freq: e.changeFrequency || "weekly", pri: String(e.priority ?? 0.5) });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `<url><loc>${u.loc.replace(/&/g, "&amp;")}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<changefreq>${u.freq}</changefreq><priority>${u.pri}</priority></url>`)
    .join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
