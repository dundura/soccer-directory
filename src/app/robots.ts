import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/focus"] },
    sitemap: [
      "https://www.soccer-near-me.com/sitemap.xml",
      "https://www.soccer-near-me.com/sitemap-video.xml",
    ],
  };
}
