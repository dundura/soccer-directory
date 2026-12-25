// Soccer Near Me -> MyGuestPlayers merge (Neil approved 2026-12-25).
// Every page request to soccer-near-me.com / www.soccer-near-me.com gets a 301 to the same path on
// myguestplayers.com, query string kept (never everything to the home page). Pure function so the
// page map can be unit-tested (scripts/test-snm-redirects.mjs) and used by src/proxy.ts.
//
// NOT redirected on the Soccer Near Me host (served there as before):
// - /api/*: links in emails already sent (unsubscribe, alert confirm, follow-ups), Stripe webhooks,
//   NextAuth (/api/auth/*), Vercel crons, OG images, form posts. API routes never change brand.
// - Any non-GET/HEAD request (form posts and server actions from a tab opened before the switch).
// - /_next/* and static files (images in sent emails, icons, manifests).
// - /robots.txt (lets Google crawl the old URLs and see the 301s) and /.well-known/*.
import { RETIRED_SNM_BLOG_REDIRECTS } from "./mgp-blog";

export const MGP_SITE = "https://myguestplayers.com";
export const SNM_HOSTS = new Set(["soccer-near-me.com", "www.soccer-near-me.com"]);

// A few Soccer Near Me paths open a different page on MyGuestPlayers. Everything else keeps its path.
// (next.config.ts redirects run before src/proxy.ts and already cover /guest-play, /browse, /ecnl, ...;
// the same answers are repeated here so this table is the whole map.)
const EXACT: Record<string, string> = {
  "/guest-play": "/", // the board is the MyGuestPlayers home page
  "/guest-play/posts": "/",
  "/players": "/",
  "/mgp": "/",
  "/services/soccer-dad": "/books-and-authors/soccer-dad",
};

/** The myguestplayers.com path for a Soccer Near Me path (no query string). */
export function mgpPathFor(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (EXACT[path]) return EXACT[path];
  const blog = /^\/blog\/([^/]+)$/.exec(path);
  if (blog && RETIRED_SNM_BLOG_REDIRECTS[blog[1]]) return new URL(RETIRED_SNM_BLOG_REDIRECTS[blog[1]]).pathname;
  const shop = /^\/shop\/([^/]+)$/.exec(path);
  if (shop) return `/gear/${shop[1]}`;
  if (path.startsWith("/mgp/")) return path.slice(4);
  return path;
}

export type MergeRedirect = { location: string; status: 301 };

/** True for a request that must be served on the Soccer Near Me host (no redirect). */
export function servedOnSnm(method: string, pathname: string): boolean {
  if (method !== "GET" && method !== "HEAD") return true;
  if (pathname === "/api" || pathname.startsWith("/api/")) return true;
  if (pathname.startsWith("/_next/") || pathname.startsWith("/.well-known/")) return true;
  if (pathname === "/robots.txt") return true;
  // Static files (an extension on the last segment), except the sitemaps, which move.
  const last = pathname.split("/").pop() || "";
  if (/\.[a-z0-9]{2,5}$/i.test(last) && !/^sitemap(-video)?\.xml$/i.test(last)) return true;
  return false;
}

/**
 * The redirect for a request, or null to serve it as usual.
 * host: the Host header (port ignored). search: "" or "?a=b".
 */
export function mergeRedirect(host: string, method: string, pathname: string, search: string): MergeRedirect | null {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  if (SNM_HOSTS.has(h)) {
    if (servedOnSnm(method, pathname)) return null;
    return { location: `${MGP_SITE}${mgpPathFor(pathname)}${search}`, status: 301 };
  }
  // Any other host (myguestplayers.com, previews): only the merged/retired Soccer Near Me blog posts move
  // to their MyGuestPlayers guide, so the site never shows two copies.
  if (method === "GET" || method === "HEAD") {
    const blog = /^\/blog\/([^/]+)\/?$/.exec(pathname);
    if (blog && RETIRED_SNM_BLOG_REDIRECTS[blog[1]]) return { location: `${new URL(RETIRED_SNM_BLOG_REDIRECTS[blog[1]]).pathname}${search}`, status: 301 };
  }
  return null;
}
