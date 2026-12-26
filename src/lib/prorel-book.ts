// The pro/rel ebook's "read online" version (myguestplayers.com/promotion-and-relegation/read).
// Source: src/content/prorel/prorel-book.html, the self-contained HTML book from the ChatGPT pack, copied in unchanged.
// To swap in a new version of the book, replace that one file (same name): this module rebuilds everything from it at
// build time.
//   - Keeps the book's <main> and its <style>; drops its own nav bar, contents dialog and script (the page draws its
//     own toolbar with the shared MyGuestPlayers header, a Contents menu built from the book's contents list, and Listen).
//   - Scopes every CSS rule under .prb so the book's styles never touch the site header or footer.
//   - The embedded Anton font is swapped for /guides/prorel/Anton.ttf, and the cover photo (first image) for
//     /guides/prorel/cover.jpg, so the page isn't ~600 KB of base64. Other images stay as they are.
//   - Sanitized: no scripts, inline event handlers, javascript: links, iframes, objects or forms get through.
//   - Citation links ([4]), "Back to cover" links and the Sources list are marked data-listen-skip, so Listen reads the
//     book, not 200 reference numbers and URLs.
import { readFileSync } from "fs";
import path from "path";

import { PROREL_COVER, PROREL_DIR } from "./prorel-book-paths";
export * from "./prorel-book-paths";
const FONT = `${PROREL_DIR}/Anton.ttf`;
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
      if (head.startsWith("@font-face")) res += `@font-face{font-family:ProRelAnton;src:url(${FONT}) format("truetype");font-display:swap}`;
      else if (!head.startsWith("@")) res += rule(head, body);
      j = close + 1;
    }
    return res;
  };
  return block(css)
    .replace(/font-family:\s*Anton/g, "font-family:ProRelAnton")
    .replace(/([\s/,])Anton,/g, "$1ProRelAnton,");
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
  const css = /<style[^>]*>([\s\S]*?)<\/style>/i.exec(src)?.[1] ?? "";
  const mainMatch = /<main[^>]*>([\s\S]*?)<\/main>/i.exec(src);
  if (!mainMatch) throw new Error("prorel book: no <main> in src/content/prorel/prorel-book.html");
  const title = (/<title>([\s\S]*?)<\/title>/i.exec(src)?.[1] ?? "").split("|")[0].trim();
  // Contents: the links in the book's own contents dialog.
  const dialog = /<dialog[^>]*>([\s\S]*?)<\/dialog>/i.exec(src)?.[1] ?? "";
  const toc = Array.from(dialog.matchAll(/<a href="(#[\w-]+)">([\s\S]*?)<\/a>/g)).map((m) => ({ href: m[1], label: m[2].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim() }));
  let html = mainMatch[1];
  let firstImg = true;
  html = html.replace(/<img\b([^>]*?)src="data:[^"]*"([^>]*)>/i, (m, a, b) => {
    if (!firstImg) return m;
    firstImg = false;
    return `<img${a}src="${PROREL_COVER}"${b} width="900" height="1200">`;
  });
  html = html
    .replace(/<a class="cite"/g, '<a class="cite" data-listen-skip')
    .replace(/<a class="back"/g, '<a class="back" data-listen-skip')
    .replace(/<section id="sources"/, '<section id="sources" data-listen-skip');
  cached = { html: sanitize(html), css: scopeCss(css), toc, title };
  return cached;
}
