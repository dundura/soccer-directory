// Server side of the Resources search (src/lib/resources-search.ts): loads every listing behind the
// /resources hub pages with the same approved-only queries those pages use, and keeps the list for
// 10 minutes per server instance so a burst of searches costs no extra database reads.
import {
  getTrainers, getEbooks, getTrainingApps, getGearItems, getPodcasts, getYoutubeChannels, getInstagramPages,
  getTikTokPages, getFacebookGroups, getBlogs, getSoccerBooks, getPhotoVideoServices, getServices, getBlogPosts,
} from "./db";
import { getMgpArticles } from "./mgp-blog-posts";
import { getAstArticles } from "./ast-articles";
import { trainingPlans, ebooks as freeEbooks, communities, CALCULATOR } from "./free-resources";
import { makeEntry, placeLine, type ResourceEntry } from "./resources-search";

const TTL_MS = 10 * 60 * 1000;
let cached: { at: number; entries: ResourceEntry[] } | null = null;
let loading: Promise<ResourceEntry[]> | null = null;

/** One source failing (or timing out) just leaves its items out. */
const safe = <T,>(p: Promise<T[]>): Promise<T[]> => p.catch(() => []);

type Listing = { slug: string; name: string; category?: string; city?: string; state?: string; description?: string };
const listings = <T extends Listing>(items: T[], type: string, base: string, person?: (x: T) => string | undefined, line?: (x: T) => string) =>
  items.map((x) => makeEntry({
    title: x.name, type, href: `${base}/${x.slug}`, person: person?.(x), category: x.category, description: x.description,
    line: line ? line(x) : placeLine(x.city, x.state) || x.category || "",
  }));

async function load(): Promise<ResourceEntry[]> {
  const [trainers, ebookItems, apps, gear, podcasts, channels, instagram, tiktok, groups, blogs, books, photoVideo, services, posts, articles] =
    await Promise.all([
      safe(getTrainers()), safe(getEbooks()), safe(getTrainingApps()), safe(getGearItems()), safe(getPodcasts()),
      safe(getYoutubeChannels()), safe(getInstagramPages()), safe(getTikTokPages()), safe(getFacebookGroups()), safe(getBlogs()),
      safe(getSoccerBooks()), safe(getPhotoVideoServices()), safe(getServices()), safe(getBlogPosts()), safe(getAstArticles()),
    ]);
  let mgpArticles: ReturnType<typeof getMgpArticles> = [];
  try { mgpArticles = getMgpArticles(); } catch { /* no content folder: skip */ }
  const mgpSlugs = new Set(mgpArticles.map((a) => a.slug));

  return [
    ...listings(trainers, "Trainer", "/trainers", (t) => t.specialty),
    ...listings(books, "Book", "/books-and-authors", (b) => b.author, (b) => (b.author ? `By ${b.author}` : b.category || "")),
    ...listings(podcasts, "Podcast", "/podcasts", (p) => p.hostName, (p) => (p.hostName ? `Hosted by ${p.hostName}` : p.category || "")),
    ...listings(channels, "YouTube channel", "/youtube-channels", (c) => c.creatorName, (c) => c.creatorName || c.category || ""),
    ...listings(instagram, "Instagram page", "/instagram-pages", (p) => p.ownerName, (p) => p.category || p.ownerName || ""),
    ...listings(tiktok, "TikTok page", "/tiktok-pages", (p) => p.ownerName, (p) => p.category || p.ownerName || ""),
    ...listings(groups, "Facebook group", "/facebook-groups", (g) => g.adminName),
    ...listings(blogs, "Blog", "/blogs", (b) => b.authorName, (b) => b.authorName || b.category || ""),
    ...listings(gear, "Gear", "/gear", undefined, (g) => g.category || ""),
    ...listings(ebookItems, "Ebook", "/ebooks", undefined, (e) => e.tagline || e.category || ""),
    ...listings(services, "Service", "/services", (s) => s.providerName),
    ...listings(photoVideo, "Photo & video", "/photo-video-services", (s) => s.providerName),
    ...listings(apps, "Training app", "/training-apps", (a) => a.providerName, (a) => a.providerName || a.category || ""),
    ...trainingPlans.map((r) => makeEntry({ title: r.title, type: "Free resource", line: "Training plan", href: r.href, description: r.description, external: true })),
    makeEntry({ title: CALCULATOR.title, type: "Free resource", line: "Tool", href: CALCULATOR.href, description: CALCULATOR.description, external: true }),
    ...freeEbooks.map((r) => makeEntry({ title: r.title, type: "Free resource", line: "Free ebook", href: r.href, description: r.description, external: true })),
    ...communities.map((r) => makeEntry({ title: r.title, type: "Free resource", line: "Facebook group", href: r.href, description: r.description, external: true })),
    ...mgpArticles.map((a) => makeEntry({ title: a.title, type: "Blog post", line: a.category, href: `/blog/${a.slug}`, category: a.category, description: a.excerpt })),
    ...posts.filter((p) => !mgpSlugs.has(p.slug)).map((p) => makeEntry({ title: p.title, type: "Blog post", line: p.category, href: `/blog/${p.slug}`, category: p.category, description: p.excerpt })),
    ...articles.map((a) => makeEntry({ title: a.title, type: "Article", line: a.categories[0] || "", href: `/articles/${a.slug}`, category: a.categories.join(" "), description: a.excerpt })),
  ];
}

/** Every searchable resource, cached for 10 minutes. */
export async function getResourceEntries(): Promise<ResourceEntry[]> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.entries;
  if (!loading) {
    loading = load()
      .then((entries) => { cached = { at: Date.now(), entries }; return entries; })
      .finally(() => { loading = null; });
  }
  return loading;
}
