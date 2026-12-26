// Import a new version of the pro/rel ebook's HTML (the self-contained "read online" file from the ChatGPT pack).
// Run: node scripts/prorel-book-import.mjs <path to Moving-Up-Moving-Down.html>
// - Every embedded data: image and font is written to public/guides/prorel/book/<hash>.<ext> (public: images and fonts
//   only) and the HTML points to it there, so the gated page isn't ~8 MB of base64. Photos in PNG become WebP.
// - The text-only HTML is written to src/content/prorel/prorel-book.html (served only behind the gate by
//   src/lib/prorel-book.ts). Nothing else in the HTML is changed here.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("usage: node scripts/prorel-book-import.mjs <book.html>");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const outDir = path.join(root, "public/guides/prorel/book");
const outHtml = path.join(root, "src/content/prorel/prorel-book.html");
const URL_DIR = "/guides/prorel/book";

mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) rmSync(path.join(outDir, f));

let html = readFileSync(src, "utf8");
const re = /data:([a-z]+\/[a-z0-9+.-]+);base64,([A-Za-z0-9+/=]+)/g;
const jobs = new Map(); // data uri -> promise of url
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "font/ttf": "ttf", "font/woff2": "woff2", "font/woff": "woff" };
let before = 0, after = 0;
for (const m of html.matchAll(re)) {
  const [uri, mime, b64] = m;
  if (jobs.has(uri) || !b64) continue;
  jobs.set(uri, (async () => {
    let buf = Buffer.from(b64, "base64");
    let ext = EXT[mime];
    if (!ext) throw new Error(`unexpected embedded type ${mime}`);
    before += buf.length;
    if (mime === "image/png") {
      const meta = await sharp(buf).metadata();
      // Photos (no transparency) are much smaller as WebP; keep PNG for anything with an alpha channel.
      if (!meta.hasAlpha) { buf = await sharp(buf).webp({ quality: 82 }).toBuffer(); ext = "webp"; }
    }
    after += buf.length;
    const name = `${createHash("sha256").update(buf).digest("hex").slice(0, 12)}.${ext}`;
    writeFileSync(path.join(outDir, name), buf);
    return `${URL_DIR}/${name}`;
  })());
}
const urls = new Map();
for (const [uri, p] of jobs) urls.set(uri, await p);
html = html.replace(re, (uri, _mime, b64) => (b64 ? urls.get(uri) : "none"));
// An empty data: URI (a placeholder background) becomes no image at all.
html = html.replace(/url\(data:[^)]*\)/g, "none");
writeFileSync(outHtml, html);
console.log(`${urls.size} files -> ${path.relative(root, outDir)} (${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB); html ${(html.length / 1e3).toFixed(0)} KB`);
