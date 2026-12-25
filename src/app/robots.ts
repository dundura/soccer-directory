import type { MetadataRoute } from "next";

// soccer-near-me.com/robots.txt (still served there, not redirected): allows crawling so Google sees the 301s to
// myguestplayers.com, and points at the MyGuestPlayers sitemaps (2026-12-25 merge).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/focus"] },
    sitemap: [
      "https://myguestplayers.com/sitemap.xml",
      "https://myguestplayers.com/sitemap-video.xml",
    ],
  };
}
