// Server-rendered metadata for MyGuestPlayers pages.
// host "mgp": pages under app/mgp (myguestplayers.com): MyGuestPlayers title, canonical,
//             og:url and OG/Twitter images on https://myguestplayers.com.
// host "snm": the same screens on soccer-near-me.com/guest-play: Soccer Near Me title and
//             canonical as before, but the MyGuestPlayers share images.
import type { Metadata } from "next";

export const MGP_ORIGIN = "https://myguestplayers.com";
export const MGP_LOGO = `${MGP_ORIGIN}/myguestplayers-assets/icons/android-chrome-512x512.png`;
/** Every MyGuestPlayers post, guide and profile is credited to the brand, never a person (Neil 2026-12-24). */
export const MGP_AUTHOR = { name: "MyGuestPlayers", type: "Organization" as const, url: MGP_ORIGIN, logo: MGP_LOGO };
const SNM_ORIGIN = "https://myguestplayers.com";
export const MGP_TAGLINE = "Guest player spots for youth tournaments, showcases and trips.";

export type MgpHost = "mgp" | "snm";

export const MGP_OG = {
  home: { file: "og-home.jpg", alt: "MyGuestPlayers: find your next game." },
  findTeams: { file: "og-find-teams.jpg", alt: "MyGuestPlayers: teams looking for guest players." },
  findPlayers: { file: "og-find-players.jpg", alt: "MyGuestPlayers: players seeking guest opportunities." },
  playerPost: { file: "og-player-post-default.jpg", alt: "MyGuestPlayers player post." },
  teamPost: { file: "og-team-post-default.jpg", alt: "MyGuestPlayers team listing." },
} as const;

export function mgpOgImage(host: MgpHost, key: keyof typeof MGP_OG) {
  const origin = host === "mgp" ? MGP_ORIGIN : SNM_ORIGIN;
  return { url: `${origin}/myguestplayers-assets/social/${MGP_OG[key].file}`, width: 1200, height: 630, alt: MGP_OG[key].alt };
}

/** Collapses whitespace and HTML from user text into a meta description. */
export function metaDescription(text: string | undefined | null, fallback = MGP_TAGLINE): string {
  const plain = (text || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (!plain) return fallback;
  return plain.length > 160 ? plain.slice(0, 157).trimEnd() + "..." : plain;
}

export function mgpMetadata(opts: {
  host: MgpHost;
  path: string;
  title: string; // page title without the site suffix
  description: string;
  image: keyof typeof MGP_OG;
  /** The page's own hero (site-relative or absolute) instead of the `image` art. */
  heroImage?: { url: string; width?: number; height?: number };
  absoluteTitle?: boolean;
  noindex?: boolean;
}): Metadata {
  const { host, path } = opts;
  const site = "MyGuestPlayers"; // one brand since the merge (2026-12-25)
  const title = opts.absoluteTitle ? opts.title : `${opts.title} | ${site}`;
  const url = `${host === "mgp" ? MGP_ORIGIN : SNM_ORIGIN}${path}`;
  const art = mgpOgImage(host, opts.image);
  const image = opts.heroImage
    ? { ...opts.heroImage, url: opts.heroImage.url.startsWith("/") ? `${MGP_ORIGIN}${opts.heroImage.url}` : opts.heroImage.url, alt: opts.title }
    : art;
  return {
    title: { absolute: title },
    description: opts.description,
    alternates: { canonical: url },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: { title, description: opts.description, url, siteName: site, type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description: opts.description, images: [{ url: image.url, alt: image.alt }] },
  };
}
