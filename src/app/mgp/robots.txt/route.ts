// myguestplayers.com/robots.txt (rewritten here by host): points at the MyGuestPlayers sitemap.
import { MGP_ORIGIN } from "@/lib/mgp-metadata";

export const dynamic = "force-static";

export function GET() {
  const body = ["User-Agent: *", "Allow: /", "Disallow: /api/", "Disallow: /admin", "Disallow: /dashboard", "", `Sitemap: ${MGP_ORIGIN}/sitemap.xml`, ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
