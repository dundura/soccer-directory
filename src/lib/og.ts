import type { Metadata } from "next";

const FALLBACK_IMAGE = "https://www.soccer-near-me.com/og-image.png";

const SITE = "https://www.soccer-near-me.com";

// Meta descriptions: plain text, at most 160 characters, cut on a word boundary (no ellipsis).
export function metaDescription(html: string, max = 160): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : text.slice(0, max)).replace(/[\s,;:\-–—]+$/, "");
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
    title,
    description: cleanDesc,
    ...(url ? { alternates: { canonical: `${SITE}${url}` } } : {}),
    openGraph: {
      title,
      description: cleanDesc,
      siteName: "Soccer Near Me",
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
    title,
    description,
    alternates: { canonical: `${SITE}${path}` },
    openGraph: { title, description, url: `${SITE}${path}`, siteName: "Soccer Near Me", type: "website", images: [{ url: FALLBACK_IMAGE, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [FALLBACK_IMAGE] },
  };
}
