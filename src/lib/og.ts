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

// og:image must be an absolute http(s) image URL. Listing fields sometimes hold other values
// (teamPhoto "color:#3B82F6" is a cover colour, not a picture): those are dropped. Site-relative
// paths ("/blog-headers/x.webp") are made absolute on myguestplayers.com.
export function ogImageUrl(url?: string | null): string | null {
  const u = (url || "").trim();
  if (!u) return null;
  if (u.includes("fbcdn.net") || u.includes("facebook.com/photo")) return null;
  if (u.startsWith("/") && !u.startsWith("//")) return `${SITE}${u}`;
  try {
    const parsed = new URL(u);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

// Stock pictures the listing pages fill in when a listing has no picture of its own.
const PLACEHOLDER_IMAGES = ["news_soccer08_16-9-ratio.webp", "/idf.webp", "ast_logo_shield_only_blue.png", "Anytime-soccer-camp.webp"];

/** The first candidate that is a real picture of the listing's own (not a cover colour or stock default). */
export function ownImage(...candidates: (string | null | undefined)[]): string | null {
  for (const c of candidates) {
    const u = ogImageUrl(c);
    if (u && !PLACEHOLDER_IMAGES.some((p) => u.includes(p))) return u;
  }
  return null;
}

/**
 * Generated share cards (src/app/og-card/route.tsx) for pages with no picture of their own.
 * Each group draws public/og-cards/mgp-<group>.jpg as its background once that file exists.
 */
export const OG_CARD_GROUPS = {
  rankings: "National rankings",
  clubs: "Youth soccer club",
  futsal: "Futsal",
  "canada-college-soccer": "College soccer in Canada",
  "hbcu-soccer": "HBCU soccer",
  "mls-next": "MLS NEXT",
  "guest-play": "Guest play",
} as const;
export type OgCardGroup = keyof typeof OG_CARD_GROUPS;

/** URL of a generated share card: the page name (and an optional short line) on the MyGuestPlayers look. */
export function ogCardUrl(group: OgCardGroup, name: string, sub?: string | null): string {
  const q = new URLSearchParams({ g: group, t: name.replace(/\s+/g, " ").trim().slice(0, 90) });
  if (sub) q.set("s", sub.replace(/\s+/g, " ").trim().slice(0, 80));
  return `${SITE}/og-card?${q.toString()}`;
}

type OgOpts = {
  /** No picture of its own: use this generated card instead of the site image. */
  card?: { group: OgCardGroup; name: string; sub?: string | null };
  /** No picture of its own: leave og:image out so the route's opengraph-image file applies. */
  routeImage?: boolean;
};

export function ogMeta(title: string, description: string, image?: string | null, url?: string, opts: OgOpts = {}): Metadata {
  const own = ogImageUrl(image);
  const ogImage = own || (opts.card ? ogCardUrl(opts.card.group, opts.card.name, opts.card.sub) : opts.routeImage ? null : FALLBACK_IMAGE);
  const cleanDesc = metaDescription(description);
  return {
    title: seoTitle(title),
    description: cleanDesc,
    ...(url ? { alternates: { canonical: `${SITE}${url}` } } : {}),
    openGraph: {
      title,
      description: cleanDesc,
      siteName: SITE_NAME,
      // Width/height only where we know them (the site image and the cards are 1200x630).
      ...(ogImage ? { images: [own ? { url: ogImage } : { url: ogImage, width: 1200, height: 630 }] } : {}),
      ...(url ? { url: `${SITE}${url}` } : {}),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: cleanDesc,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

// Static index pages: canonical + og:url for the page itself (otherwise they inherit the homepage og:url).
// `image`: the page's own hero (absolute or site-relative); the site image when it has none.
export function pageMeta(path: string, title: string, description: string, image?: string | null): Metadata {
  const own = ogImageUrl(image);
  const img = own ? { url: own } : { url: FALLBACK_IMAGE, width: 1200, height: 630 };
  return {
    title: seoTitle(title),
    description: metaDescription(description),
    alternates: { canonical: `${SITE}${path}` },
    openGraph: { title, description, url: `${SITE}${path}`, siteName: SITE_NAME, type: "website", images: [img] },
    twitter: { card: "summary_large_image", title, description, images: [img.url] },
  };
}
