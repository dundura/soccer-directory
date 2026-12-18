// MyGuestPlayers launch articles (Neil 2026-12-17). Each post is a Markdown file in
// src/content/mgp-blog/<slug>.md with JSON-style front matter (title, slug, date, author,
// excerpt, metaTitle, metaDescription, category, featuredImage, imageAlt). They are shown on
// myguestplayers.com/blog alongside any "Guest Play" posts from the blog table.
import fs from "node:fs";
import path from "node:path";
import { Marked } from "marked";

export type MgpArticle = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  author: string;
  excerpt: string;
  metaTitle: string;
  metaDescription: string;
  category: string;
  image: string; // public path
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  readTime: string;
  html: string;
};

const DIR = path.join(process.cwd(), "src/content/mgp-blog");

const marked = new Marked({ gfm: true });

function parse(file: string): MgpArticle {
  const raw = fs.readFileSync(path.join(DIR, file), "utf8").replace(/\r\n/g, "\n");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`mgp-blog: no front matter in ${file}`);
  const fm: Record<string, unknown> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) fm[line.slice(0, i).trim()] = JSON.parse(line.slice(i + 1).trim());
  }
  const body = raw.slice(m[0].length);
  const words = body.split(/\s+/).filter(Boolean).length;
  let html = marked.parse(body, { async: false }) as string;
  // Headings get ids so a table or list can link to a section: "## 2. Techne Futbol — Best for ..."
  // becomes id="techne-futbol"; other headings use their whole text.
  const slugify = (t: string) => t.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  html = html.replace(/<h([23])>([\s\S]*?)<\/h\1>/g, (_m, lvl: string, inner: string) => {
    const named = inner.match(/^\d+\.\s+(.+?)\s+(?:—|&mdash;|-)\s/);
    return `<h${lvl} id="${slugify(named ? named[1] : inner)}">${inner}</h${lvl}>`;
  });
  // Tables scroll sideways on narrow phones instead of squeezing.
  // On phones each table row becomes a small card, so every cell carries its column name.
  html = html.replace(/<table>([\s\S]*?)<\/table>/g, (_m, inner: string) => {
    const heads = [...(inner.match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? "").matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((h) => h[1].replace(/<[^>]+>/g, "").replace(/"/g, "&quot;").trim());
    const body = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (_r, row: string) => {
      let i = 0;
      return "<tr>" + row.replace(/<td([^>]*)>/g, (_t, attrs: string) => `<td${attrs} data-label="${heads[i++] ?? ""}">`) + "</tr>";
    });
    return `<div class="mgp-table-wrap"><table>${body}</table></div>`;
  });
  // Outside links open in a new tab; links between our own pages stay in the tab.
  html = html.replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"');
  // GFM task list: a printable checklist, not clickable boxes.
  html = html.replace(/<li><input disabled="" type="checkbox">\s*/g, '<li class="mgp-check">');
  // Easier reading: the text before the first section is an intro box, and each "##"
  // section (heading + its text) sits in its own white card on the page's light background.
  {
    const parts = html.split(/(?=<h2[\s>])/);
    const intro = parts[0].trim() && !parts[0].startsWith("<h2") ? `<div class="mgp-intro">${parts.shift()}</div>` : "";
    html = intro + parts.map((sec) => `<section class="mgp-sec">${sec}</section>`).join("");
  }
  const s = (k: string) => String(fm[k] ?? "");
  return {
    slug: s("slug").replace(/^\/?blog\//, ""),
    title: s("title"),
    date: s("date"),
    author: s("author"),
    excerpt: s("excerpt"),
    metaTitle: s("metaTitle") || s("title"),
    metaDescription: s("metaDescription") || s("excerpt"),
    category: s("category"),
    image: s("featuredImage"),
    imageAlt: s("imageAlt"),
    imageWidth: Number(fm.imageWidth) || 1200,
    imageHeight: Number(fm.imageHeight) || 800,
    readTime: `${Math.max(1, Math.round(words / 230))} min`,
    html,
  };
}

// Launch order (the manifest's order) wins over file names.
const ORDER = [
  "what-is-a-guest-player-youth-soccer",
  "how-to-find-a-guest-player-spot",
  "guest-player-paperwork-checklist",
  "coaches-guide-to-guest-players",
  "best-soccer-training-apps-2027",
];

let cache: MgpArticle[] | null = null;
export function getMgpArticles(): MgpArticle[] {
  if (cache) return cache;
  const all = fs.readdirSync(DIR).filter((f) => f.endsWith(".md")).map(parse);
  const rank = (s: string) => (ORDER.indexOf(s) + 1 || 999);
  cache = all.sort((a, b) => b.date.localeCompare(a.date) || rank(a.slug) - rank(b.slug));
  return cache;
}

export function getMgpArticle(slug: string): MgpArticle | null {
  return getMgpArticles().find((a) => a.slug === slug) ?? null;
}

/** "2026-12-17" -> "Dec 17, 2026" (the blog table's date style). */
export function articleDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
