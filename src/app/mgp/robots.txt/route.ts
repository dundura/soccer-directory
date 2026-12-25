// myguestplayers.com/robots.txt (rewritten here by host): points at the MyGuestPlayers sitemaps (the directory
// pages merged in from Soccer Near Me on 2026-12-25 are in sitemap.xml; videos in sitemap-video.xml).
import { MGP_ORIGIN } from "@/lib/mgp-metadata";

export const dynamic = "force-static";

export function GET() {
  const body = ["User-Agent: *", "Allow: /", "Disallow: /api/", "Disallow: /admin", "Disallow: /dashboard", "Disallow: /focus", "", `Sitemap: ${MGP_ORIGIN}/sitemap.xml`, `Sitemap: ${MGP_ORIGIN}/sitemap-video.xml`, ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
