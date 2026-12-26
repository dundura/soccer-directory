// The pro/rel ebook's "read online" version (myguestplayers.com/promotion-and-relegation/read).
// Source: src/content/prorel/prorel-book.html, the HTML book from the ChatGPT pack ("Moving Up, Moving Down.") with its
// embedded images and fonts moved to public/guides/prorel/book/ by scripts/prorel-book-import.mjs. To swap in a new
// version of the book, run that script on the new HTML: this module rebuilds everything from it at build time.
//   - Keeps the book's <main> and its <style>; drops its own toolbar, Listen buttons and script (the page draws its
//     own toolbar with the shared MyGuestPlayers header, a Contents menu built from the book's Contents page, and Listen).
//   - Scopes every CSS rule under .prb so the book's styles never touch the site header or footer; its fonts are
//     renamed (ProRelAnton, ProRelLato) so they never clash with the site's.
//   - Sanitized: no scripts, inline event handlers, javascript: links, iframes, objects or forms get through.
//   - Citation links ([4]), the Contents page and the Sources pages are marked data-listen-skip, so Listen reads the
//     book, not reference numbers and URLs (page footers are skipped by the Listen button itself).
import { readFileSync } from "fs";
import path from "path";

export * from "./prorel-book-paths";
const SCOPE = ".mgpx .prb";

export type ProRelBook = { html: string; css: string; toc: { href: string; label: string }[]; title: string };

/** Prefix each selector of a flat stylesheet (with @media / @font-face blocks) with the scope. */
function scopeCss(css: string): string {
  const rule = (sel: string, body: string) => {
    const scoped = sel.split(",").map((s) => {
      const t = s.trim();
      if (!t) return "";
      if (/^(html|body)$/.test(t)) return SCOPE;
      if (/^(html|body)\s/.test(t)) return `${SCOPE} ${t.replace(/^(html|body)\s+/, "")}`;
      if (t === "*") return `${SCOPE},${SCOPE} *`;
      return `${SCOPE} ${t}`;
    }).filter(Boolean).join(",");
    return `${scoped}{${body}}`;
  };
  const block = (src: string): string => {
    let res = "";
    let j = 0;
    while (j < src.length) {
      const open = src.indexOf("{", j);
      if (open < 0) break;
      const head = src.slice(j, open).trim();
      if (head.startsWith("@media")) {
        let depth = 1, k = open + 1;
        while (k < src.length && depth) { if (src[k] === "{") depth++; else if (src[k] === "}") depth--; k++; }
        res += `${head}{${block(src.slice(open + 1, k - 1))}}`;
        j = k;
        continue;
      }
      const close = src.indexOf("}", open);
      const body = src.slice(open + 1, close);
      if (head.startsWith("@font-face")) res += `@font-face{${body.replace(/font-family:\s*["']?(Anton|Lato)["']?/, "font-family:ProRel$1")};font-display:swap}`;
      else if (!head.startsWith("@")) res += rule(head, body.replace(/\b(Anton|Lato)\b/g, "ProRel$1"));
      j = close + 1;
    }
    return res;
  };
  return block(css);
}

function sanitize(html: string): string {
  let h = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<(iframe|object|embed|form|dialog|nav|button|progress|input|select|textarea)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(iframe|object|embed|input|link|meta|base)\b[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
  // Outside links open in a new tab.
  h = h.replace(/<a\s+([^>]*?)href="(https?:\/\/[^"]+)"/gi, (_m, pre, url) => `<a ${pre}href="${url}" target="_blank" rel="nofollow noopener noreferrer"`);
  if (/<script|\son[a-z]+=|javascript:/i.test(h)) throw new Error("prorel book: unsafe markup left after sanitizing");
  return h;
}

let cached: ProRelBook | null = null;

export function loadProRelBook(): ProRelBook {
  if (cached) return cached;
  const src = readFileSync(path.join(process.cwd(), "src/content/prorel/prorel-book.html"), "utf8");
  const css = Array.from(src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)).map((m) => m[1]).join("\n");
  const mainMatch = /<main[^>]*>([\s\S]*?)<\/main>/i.exec(src);
  if (!mainMatch) throw new Error("prorel book: no <main> in src/content/prorel/prorel-book.html");
  const title = (/<title>([\s\S]*?)<\/title>/i.exec(src)?.[1] ?? "").split("|")[0].trim();
  let html = mainMatch[1];
  const text = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  // Contents: the one-page summary, then every entry of the book's own Contents page.
  const contentsPage = /<section[^>]*id="contents"[^>]*>([\s\S]*?)<\/section>/i.exec(html)?.[1] ?? "";
  const toc = Array.from(contentsPage.matchAll(/<a class="item" href="(#[\w-]+)"><span>([\s\S]*?)<\/span>/g)).map((m) => ({ href: m[1], label: text(m[2]) }));
  const summaryH2 = /<section[^>]*id="summary"[^>]*>[\s\S]*?<h2>([\s\S]*?)<\/h2>/i.exec(html)?.[1];
  if (summaryH2) toc.unshift({ href: "#summary", label: text(summaryH2) });
  if (toc.length < 10) throw new Error("prorel book: Contents page not found");
  html = html
    // The book's own Listen block (button + waveform) on the "Before you start." page: the toolbar has the one Listen.
    .replace(/<div class="listen">[\s\S]*?<\/button><div aria-hidden="true" class="wave">(?:<i[^>]*><\/i>)*<\/div><\/div>/, "")
    .replace(/<span class="ref">/g, '<span class="ref" data-listen-skip>')
    .replace(/<a href="#ref/g, '<a data-listen-skip href="#ref')
    .replace(/<section([^>]*)id="contents"/, '<section$1id="contents" data-listen-skip')
    .replace(/<section([^>]*)data-key="sources"/g, '<section$1data-key="sources" data-listen-skip');
  // Images (from public/guides/prorel/book/): all but the cover photo load as the reader scrolls.
  let n = 0;
  html = html.replace(/<img\b/g, (m) => (n++ === 0 ? `${m} fetchpriority="high"` : `${m} loading="lazy" decoding="async"`));
  cached = { html: sanitize(html), css: scopeCss(css), toc, title };
  return cached;
}
