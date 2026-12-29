// Shared blog article template, step 1 (Neil 2026-12-21, "Blog Redesign" standards).
// Takes a post's stored HTML exactly as it is in the database / Markdown file and prepares it
// for the magazine template at render time. Nothing here is written back: the stored content is
// unchanged, so the template can be rolled back by reverting the code.
//
// What it does:
//  - drops document wrappers pasted in from WordPress (<!DOCTYPE>, <html>, <head>, <body>, comments)
//    but keeps each widget's own <style> so legacy tables and boxes keep their layout
//  - removes an in-content <h1> that repeats the title (the template prints the one H1)
//  - removes in-content Article/BlogPosting JSON-LD (the template prints one BlogPosting), keeping
//    any other structured data (FAQPage ...) and reading the author name from it
//  - takes the opening paragraph out as the lead (it answers the main question, AEO)
//  - numbers every editorial H2 (01, 02 ...) and gives it a stable id, keeping existing ids
//  - marks the slots before H2s where a call to action may sit (never inside a box)
//  - lazy-loads inline images, drops a second copy of the lead image, wraps tables for scrolling,
//    and makes sure Amazon links carry rel="sponsored"

export type TocEntry = { id: string; label: string };

export type PreparedArticle = {
  /** Opening paragraph (HTML of the <p> contents), or null when the post has none before its first heading. */
  lead: string | null;
  /** Article body after the lead, with numbered headings. Contains slot markers, see fillSlots(). */
  body: string;
  toc: TocEntry[];
  /** H2 indexes (1-based position among editorial H2s) where a call to action may be placed. */
  slots: number[];
  headingCount: number;
  words: number;
  inlineImages: number;
  imagesWithoutAlt: number;
  hasAffiliateLinks: boolean;
  hasDisclosure: boolean;
  /** Author name from the post's own Article JSON-LD, when it had one. */
  jsonLdAuthor: string | null;
  /** A pasted in-content H1 that differs from the title, shown as the subtitle. */
  dek: string | null;
  /** True when the template had to add a "Key points" heading (post had no headings). */
  addedHeading: boolean;
  /** True when no opening paragraph was found before the first heading. */
  noLead: boolean;
};

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
// Containers a call to action must never be dropped into.
// Judged per class token, so wrappers like "ast-idcamp-widget" or "nc-camps-article" stay open.
const BOXY_TOKEN = /(^|-)(box|card|tag|grid|callout|note|pick|faq|toc|quote|testimonial|pricing|product|step|tier|stat|camp|table|tablewrap|hero|figure|fig|timeline|pros|cons|feature|budget|cta|badge|pill|meta|caption|bio)(-|$)|^snm-(?!guide)|^mgp-(?!article)/i;
const isBoxy = (cls: string) => cls.split(/\s+/).some((t) => t && BOXY_TOKEN.test(t));
// An opening box the lead paragraph may be lifted out of (the intro many pasted posts start with).
const INTRO_BOX = /(^|\s)(action-box|highlight-box|intro-box|summary-box|snm-answer)(\s|$)/i;
// Headings that are not editorial sections (promos, author boxes) stay out of the contents and numbering.
const SKIP_TOC = /cta|related|toc|newsletter|subscribe|footer|about|author|bio|snm-pick|promo/i;

export function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
}

export function slugify(t: string): string {
  return t.toLowerCase().replace(/&[a-z#0-9]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "section";
}

const norm = (s: string) => stripTags(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
function similar(a: string, b: string): boolean {
  const A = new Set(norm(a)), B = norm(b);
  if (!A.size || !B.length) return false;
  const hit = B.filter((w) => A.has(w)).length;
  return hit / Math.max(A.size, B.length) >= 0.6;
}

type Open = { tag: string; cls: string; start: number };
/** Walks the tags of `html` and calls `visit` at every tag with the stack of open elements before it. */
function walk(html: string, visit: (m: RegExpExecArray, stack: Open[]) => void) {
  const stack: Open[] = [];
  const re = /<(\/?)([a-zA-Z][\w-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const [, close, rawTag, attrs, selfClose] = m;
    const tag = rawTag.toLowerCase();
    visit(m, stack);
    if (tag === "style" || tag === "script") {
      if (!close) {
        const end = html.toLowerCase().indexOf(`</${tag}>`, re.lastIndex);
        re.lastIndex = end < 0 ? html.length : end;
      }
      continue;
    }
    if (VOID.has(tag) || selfClose) continue;
    if (close) {
      const i = stack.map((s) => s.tag).lastIndexOf(tag);
      if (i >= 0) stack.length = i;
    } else {
      stack.push({ start: m.index, tag, cls: (attrs.match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1] ?? "") + " " + (attrs.match(/\bid\s*=\s*["']([^"']*)["']/i)?.[1] ?? "") });
    }
  }
}

const insertable = (stack: Open[]) =>
  stack.every((s) => ["div", "section", "article", "main", "body"].includes(s.tag) && !isBoxy(s.cls));

/** End index (after the closing tag) of the element that opens at `start`. */
function elementEnd(html: string, start: number, tag: string): number {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  re.lastIndex = start;
  let depth = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return re.lastIndex;
  }
  return html.length;
}

function cleanJsonLd(html: string): { html: string; author: string | null } {
  let author: string | null = null;
  const out = html.replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, (whole, json: string) => {
    try {
      const data = JSON.parse(json);
      const list: Record<string, unknown>[] = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
      const isArticle = (o: Record<string, unknown>) => /^(Article|BlogPosting|NewsArticle)$/.test(String(o["@type"]));
      for (const o of list.filter(isArticle)) {
        const a = o.author as { name?: string } | { name?: string }[] | undefined;
        const name = Array.isArray(a) ? a[0]?.name : a?.name;
        if (name && !author) author = name;
      }
      const keep = list.filter((o) => !isArticle(o));
      if (keep.length === list.length) return whole;
      if (!keep.length) return "";
      return `<script type="application/ld+json">${JSON.stringify(keep.length === 1 ? keep[0] : keep).replace(/</g, "\\u003c")}</script>`;
    } catch {
      return whole;
    }
  });
  return { html: out, author };
}

export function prepareArticleHtml(raw: string, opts: { title: string; heroImage?: string | null; fallbackLead?: string | null }): PreparedArticle {
  let html = (raw || "").replace(/\r\n/g, "\n");

  // 1. Document wrappers and comments. Styles inside <head> are kept (moved out of the head).
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  html = html.replace(/<head\b[^>]*>([\s\S]*?)<\/head>/gi, (_m, inner: string) => (inner.match(/<style[\s\S]*?<\/style>/gi) || []).join("\n"));
  html = html.replace(/<!DOCTYPE[^>]*>|<\/?(html|body)\b[^>]*>|<title>[\s\S]*?<\/title>|<meta\b[^>]*>/gi, "");

  // 2. JSON-LD
  const ld = cleanJsonLd(html);
  html = ld.html;

  // 3. In-content H1s: the template prints the one H1. A pasted H1 repeating the title goes; the first
  //    other one (usually a longer working title) becomes the subtitle under the H1; any later one
  //    becomes an H2.
  let dek: string | null = null;
  html = html.replace(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/gi, (_m, attrs: string, inner: string) => {
    if (similar(inner, opts.title)) return "";
    if (dek === null) { dek = stripTags(inner); return ""; }
    return `<h2${attrs}>${inner}</h2>`;
  });

  // 4. Images: no second copy of the lead image; lazy-load the rest.
  const heroKey = (opts.heroImage || "").split("?")[0];
  let inlineImages = 0, imagesWithoutAlt = 0;
  html = html.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    if (heroKey && src.split("?")[0] === heroKey) return "";
    inlineImages++;
    if (!/\balt\s*=/i.test(tag) || /\balt\s*=\s*["']\s*["']/i.test(tag)) imagesWithoutAlt++;
    let t = tag;
    if (!/\bloading\s*=/i.test(t)) t = t.replace(/^<img/i, '<img loading="lazy"');
    if (!/\bdecoding\s*=/i.test(t)) t = t.replace(/^<img/i, '<img decoding="async"');
    return t;
  });

  // 5. Tables scroll inside their own box on phones.
  html = html.replace(/<table\b/gi, '<div class="bl-table"><table').replace(/<\/table>/gi, "</table></div>");

  // 6. Affiliate links keep their tracking and get the sponsored relationship.
  // No "As an Amazon Associate..." line inside articles (Neil 2026-12-29).
  html = html.replace(/<p\b[^>]*>\s*(?:<(?:em|i|small|strong)\b[^>]*>\s*)*As an Amazon Associate[^<]*(?:<\/(?:em|i|small|strong)>\s*)*<\/p>/gi, "");

  let hasAffiliateLinks = false;
  html = html.replace(/<a\b([^>]*\bhref\s*=\s*["'][^"']*(?:amazon\.[a-z.]+|amzn\.to)[^"']*["'][^>]*)>/gi, (_m, attrs: string) => {
    hasAffiliateLinks = true;
    const rel = attrs.match(/\brel\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
    const want = new Set([...rel.split(/\s+/).filter(Boolean), "sponsored", "nofollow", "noopener"]);
    const next = attrs.replace(/\s*\brel\s*=\s*["'][^"']*["']/i, "");
    return `<a${next} rel="${[...want].join(" ")}">`;
  });
  const hasDisclosure = /amazon associate|affiliate link|earn (a )?(small )?commission|qualifying purchases/i.test(stripTags(html));

  // 7. Lead: the first real paragraph before the first heading, outside any box.
  let lead: string | null = null;
  let leadFromBody = false;
  {
    const firstH2 = html.search(/<h2\b/i);
    let found: { start: number; end: number; inner: string; box: Open | null } | null = null;
    walk(html, (m, stack) => {
      if (found || m[1] || m[2].toLowerCase() !== "p") return;
      if (firstH2 >= 0 && m.index > firstH2) return;
      let box: Open | null = null;
      if (!insertable(stack)) {
        const last = stack[stack.length - 1];
        if (!last || !INTRO_BOX.test(last.cls) || !insertable(stack.slice(0, -1))) return;
        box = last;
      }
      const close = html.toLowerCase().indexOf("</p>", m.index);
      if (close < 0) return;
      const inner = html.slice(m.index + m[0].length, close);
      if (/<p\b/i.test(inner)) return;
      if (stripTags(inner).length < (box ? 80 : 50)) return;
      found = { start: m.index, end: close + 4, inner, box };
    });
    if (found) {
      const f = found as { start: number; end: number; inner: string; box: Open | null };
      lead = f.inner.trim();
      leadFromBody = true;
      html = html.slice(0, f.start) + html.slice(f.end);
      if (f.box) {
        // The intro box loses its paragraph; when only a heading is left, the heading (often the
        // question the lead answers) joins the lead and the empty box goes.
        const end = elementEnd(html, f.box.start, f.box.tag);
        const boxHtml = html.slice(f.box.start, end);
        const rest = boxHtml.replace(/^<[^>]+>|<\/[a-z]+>$/gi, "");
        const withoutHeadings = rest.replace(/<h[1-6]\b[\s\S]*?<\/h[1-6]>/gi, "");
        if (!stripTags(withoutHeadings)) {
          const q = rest.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1];
          if (q) lead = `<strong class="bl-q">${q.trim()}</strong> ${lead}`;
          html = html.slice(0, f.box.start) + html.slice(end);
        }
      }
    } else if (opts.fallbackLead) {
      lead = escapeHtml(opts.fallbackLead);
    }
  }

  // 8. Headings. A post with no headings at all gets one "Key points" heading over the text that
  //    follows the lead (no copy changes), so even short posts have a section in the contents.
  let addedHeading = false;
  if (!/<h2\b/i.test(html) && stripTags(html.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "")).length > 80) {
    html = `<h2>Key points</h2>\n${html}`;
    addedHeading = true;
  }

  const toc: TocEntry[] = [];
  const used = new Set<string>();
  for (const m of html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)) used.add(m[1]);
  const h2s: { start: number; end: number; replacement: string; insertable: boolean }[] = [];
  walk(html, (m, stack) => {
    if (m[1] || m[2].toLowerCase() !== "h2") return;
    if (stack.some((s) => SKIP_TOC.test(s.cls) || s.tag === "aside" || s.tag === "nav")) return;
    const close = html.toLowerCase().indexOf("</h2>", m.index);
    if (close < 0) return;
    const attrs = m[3] || "";
    let inner = html.slice(m.index + m[0].length, close);
    const label = stripTags(inner).replace(/^(?:#?\d{1,2}[.):]|step \d+[.:]?)\s+/i, "");
    if (!label) return;
    inner = inner.replace(/^(\s*(?:<[^>]+>\s*)*)(?:#?\d{1,2}[.):])\s+/, "$1");
    let id = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!id) {
      const base = slugify(label);
      id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
    }
    const n = String(toc.length + 1).padStart(2, "0");
    toc.push({ id, label });
    const rest = attrs.replace(/\s*\bid\s*=\s*["'][^"']*["']/i, "").replace(/\s*\btabindex\s*=\s*["'][^"']*["']/i, "");
    h2s.push({
      start: m.index,
      end: close + 5,
      insertable: insertable(stack),
      replacement: `<h2 id="${id}" tabindex="-1"${rest}><span class="bl-num" aria-hidden="true">${n}</span><span class="bl-h2t">${inner}</span></h2>`,
    });
  });
  const slots: number[] = [];
  let out = "";
  let pos = 0;
  h2s.forEach((h, i) => {
    out += html.slice(pos, h.start);
    if (i > 0 && h.insertable) {
      out += `<!--bl-slot-${i}-->`;
      slots.push(i);
    }
    out += h.replacement;
    pos = h.end;
  });
  out += html.slice(pos);

  const text = stripTags(out.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, "")) + " " + stripTags(lead || "");
  return {
    lead,
    body: out.trim(),
    toc,
    slots,
    headingCount: toc.length,
    words: text.split(/\s+/).filter(Boolean).length,
    inlineImages,
    imagesWithoutAlt,
    hasAffiliateLinks,
    hasDisclosure,
    jsonLdAuthor: ld.author,
    dek,
    addedHeading,
    noLead: !leadFromBody,
  };
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Puts call-to-action HTML into the chosen slots and removes the unused slot markers. */
export function fillSlots(body: string, fill: Record<number, string>): string {
  return body.replace(/<!--bl-slot-(\d+)-->/g, (_m, i: string) => fill[Number(i)] ?? "");
}

/**
 * Chooses where the in-body calls to action go: each one before an H2, at least one full section
 * after the previous one, and always with more article after it. Short posts (< 400 words) get none
 * (only the Free Skill Moves row after the opening paragraph).
 */
export function planSlots(p: PreparedArticle, count: number): number[] {
  if (p.words < 400) return [];
  // Long articles keep two sections between promotions, shorter ones at least one.
  const gap = p.headingCount >= 8 ? 3 : 2;
  const picked: number[] = [];
  for (const s of p.slots) {
    if (picked.length >= count) break;
    if (!picked.length || s - picked[picked.length - 1] >= gap) picked.push(s);
  }
  return picked;
}
