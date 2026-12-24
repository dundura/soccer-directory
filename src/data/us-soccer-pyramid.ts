/** The US soccer pyramid, youth to pro (MyGuestPlayers pillar, Neil 2026-12-24).
 *  The article itself is a "Guest Play" blog_posts row (Downloads/To Do/190. US soccer pyramid/article.html),
 *  added with that folder's publish script once Neil OKs it. This file holds the art and logo paths. */
export const PYRAMID_PILLAR = "us-soccer-pyramid-explained-2026-27";
export const PYRAMID_PILLAR_PATH = `/blog/${PYRAMID_PILLAR}`;

const DIR = "/blog-pyramid";

/** Neil's ChatGPT art (brief: chatgpt-graphics-brief.txt in the 190 folder). Flip ART_READY to true once
 *  pyramid-hero.jpg (1600x900, titled) and pyramid-social.jpg (1200x630, titled) are in public/blog-pyramid,
 *  and delete the plain stand-in header line for this slug in data/blog-headers.ts (MGP_HEADERS). */
export const PYRAMID_ART_READY = false;
export const PYRAMID_ART = {
  hero: `${DIR}/pyramid-hero.jpg`,
  social: `${DIR}/pyramid-social.jpg`,
};

/** Page hero: Neil's titled header once it exists, else null (the DB cover is used). */
export function pyramidHero(slug: string): string | null {
  return slug === PYRAMID_PILLAR && PYRAMID_ART_READY ? PYRAMID_ART.hero : null;
}

export function pyramidSocial(slug: string, origin: string): { url: string; width: number; height: number } | null {
  return slug === PYRAMID_PILLAR && PYRAMID_ART_READY ? { url: `${origin}${PYRAMID_ART.social}`, width: 1200, height: 630 } : null;
}
