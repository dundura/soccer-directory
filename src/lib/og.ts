import type { Metadata } from "next";

// Soccer Near Me merged into MyGuestPlayers (2026-12-25): canonicals, og:url and site name are MyGuestPlayers.
const FALLBACK_IMAGE = "https://myguestplayers.com/myguestplayers-assets/social/og-home.jpg";

const SITE = "https://myguestplayers.com";
const SITE_NAME = "MyGuestPlayers";

// Meta descriptions: plain text, at most 160 characters, cut on a word boundary (no ellipsis).
export function metaDescription(html: string, max = 160): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : text.slice(0, max)).replace(/[\s,;:\-–—]+$/, "");
}

// <title>: at most ~60 characters so search results don't cut it off. Fixes "City , State" spacing,
// then drops the trailing brand part ("| MyGuestPlayers", "| MyGuestPlayers Blog") if the title is
// still too long. Descriptive parts like "| Soccer Camp in Austin, Texas" are kept.
export function seoTitle(title: string, max = 60): string {
  const t = title.replace(/\s+,/g, ",").replace(/\s{2,}/g, " ").trim();
  if (t.length <= max) return t;
  return t.replace(/ \| (?:MyGuestPlayers|Soccer Near Me)[^|]*$/, "");
}

function isValidOgImage(url?: string | null): string | null {
  if (!url) return null;
  if (url.includes("fbcdn.net") || url.includes("facebook.com/photo")) return null;
  return url;
}

export function ogMeta(title: string, description: string, image?: string | null, url?: string): Metadata {
  const ogImage = isValidOgImage(image) || FALLBACK_IMAGE;
  const cleanDesc = metaDescription(description);
  return {
    title: seoTitle(title),
    description: cleanDesc,
    ...(url ? { alternates: { canonical: `${SITE}${url}` } } : {}),
    openGraph: {
      title,
      description: cleanDesc,
      siteName: SITE_NAME,
      images: [{ url: ogImage, width: 1200, height: 630 }],
      ...(url ? { url: `${SITE}${url}` } : {}),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: cleanDesc,
      images: [ogImage],
    },
  };
}

// Static index pages: canonical + og:url for the page itself (otherwise they inherit the homepage og:url).
export function pageMeta(path: string, title: string, description: string): Metadata {
  return {
    title: seoTitle(title),
    description: metaDescription(description),
    alternates: { canonical: `${SITE}${path}` },
    openGraph: { title, description, url: `${SITE}${path}`, siteName: SITE_NAME, type: "website", images: [{ url: FALLBACK_IMAGE, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [FALLBACK_IMAGE] },
  };
}
