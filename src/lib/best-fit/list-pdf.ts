// "Find my best fit" list PDF (Neil 2026-12-24, ChatGPT design: Downloads/To Do/211 v2-email-pdf).
// Attached to the list email. Same matches as the saved list page (/best-fit/list), one row each:
// position, crest (or initials badge), name, city, reasons from the data, national rank (blank when the
// guide has none), "See the club" link. No guest-play CTA (Neil: guest play is a later email); the navy
// footer band links back to the saved list instead.
//
// Rendering: headless Chromium. On Vercel (Linux) @sparticuz/chromium + puppeteer-core; locally
// CHROME_PATH or the installed Chrome. Fonts are embedded from src/data/best-fit/pdf (OFL), crests and
// the logo load from myguestplayers.com.
import { readFile } from "fs/promises";
import path from "path";
import { BF_SITE } from "./emails";
import { GUIDES, initials, seeLabel, type Match } from "./shared";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const LOGO = `${BF_SITE}/myguestplayers-assets/brand/wordmark-exact.png`;
const FONT_DIR = path.join(process.cwd(), "src/data/best-fit/pdf");

/** National rank from the match data: N1 "Ranked #N nationally", ECNL / GA "#N ECNL Girls" levels. */
export function nationalRank(m: Match): string {
  const why = /Ranked #(\d+) nationally/.exec(m.why);
  if (why) return why[1];
  const lvl = /^#(\d+) (ECNL|Girls Academy)\b/.exec(m.level);
  return lvl ? lvl[1] : "";
}

const DISTANCE = /\b\d+ mi\b|^Close to home|^A longer drive|^Just over the state line/;

/** "4 mi · N1 · SAPL · Mid-Atlantic District 3 · 2026 Finals: 1 team", built from the match's own data. */
export function pdfReasons(m: Match): string {
  const segs = m.why.split(" · ").map((s) => s.trim()).filter(Boolean)
    .filter((s) => !/^Ranked #\d+ nationally$/.test(s))
    .filter((s) => m.miles === undefined || !DISTANCE.test(s));
  const dist = m.miles === undefined ? "" : m.border ? `${m.miles} mi, just over the state line` : `${m.miles} mi`;
  const level = m.level && !m.level.startsWith("#") && !/^\d+ mi$/.test(m.level) && !segs.includes(m.level) ? m.level : "";
  return [dist, level, ...segs, ...(m.chips ?? [])].filter(Boolean).join(" · ");
}

const singular = (noun: string) => noun.replace(/ies$/, "y").replace(/s$/, "");

let fontCss: Promise<string> | null = null;
function fonts(): Promise<string> {
  fontCss ??= (async () => {
    const b64 = async (f: string) => (await readFile(path.join(FONT_DIR, f))).toString("base64");
    const [anton, inter, interB] = await Promise.all([b64("Anton.ttf"), b64("Inter_400Regular.ttf"), b64("Inter_700Bold.ttf")]);
    return `@font-face{font-family:Anton;src:url(data:font/ttf;base64,${anton})}@font-face{font-family:Inter;src:url(data:font/ttf;base64,${inter})}@font-face{font-family:Inter;font-weight:bold;src:url(data:font/ttf;base64,${interB})}`;
  })().catch((e) => { fontCss = null; throw e; });
  return fontCss;
}

export async function listPdfHtml(opts: { guide: string; matches: Match[]; answersLine: string; listUrl: string }): Promise<string> {
  const ui = GUIDES[opts.guide];
  const name = ui?.name ?? "clubs";
  const noun = ui?.noun ?? "clubs";
  const n = opts.matches.length;
  const rows = opts.matches.map((m, i) => {
    const rank = nationalRank(m);
    const badge = m.logo ? `<img class="badge" src="${esc(m.logo)}" alt="">` : `<span>${esc(initials(m.name))}</span>`;
    return `<article><i>${i + 1}</i>${badge}<section><strong>${esc(m.name)}</strong>${esc(m.place)}<br>${esc(pdfReasons(m))}</section><nav>${rank ? `<b>National #${rank}</b>` : ""}<a href="${esc(m.href)}">${esc(m.cta ?? seeLabel(m.href))} →</a></nav></article>`;
  }).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${await fonts()}*{box-sizing:border-box}body{margin:0;color:#0f3154;font:14px Inter,Arial,sans-serif}
@page{size:letter;margin:0}body{width:816px;padding:33px 40px}header{display:flex;justify-content:space-between;align-items:center}header img{width:185px}header b{font-size:12px;letter-spacing:2px;color:#bd2933}h1{font:44px/1.16 Anton;text-transform:uppercase;margin:17px 0 9px}em{color:#dc373e;font-style:normal}aside{padding:11px 13px;border-left:4px solid #dc373e;background:#eff6fd;margin-bottom:7px}
article{display:flex;gap:12px;align-items:center;min-height:72px;border-bottom:1px solid #d8e1ea;break-inside:avoid;padding:7px 0}
i{width:27px;flex:none;text-align:center;font:23px Anton;color:#dc373e;font-style:normal}
span,img.badge{width:45px;height:45px;flex:none;object-fit:contain;border-radius:50%;border:2px solid #dc373e;display:grid;place-items:center;background:#0f3154;color:white;font:bold 13px Arial}img.badge{background:white;border-color:#dee6ee;padding:3px}
section{flex:1;font-size:13px;color:#43596e;line-height:1.55}strong{color:#0f3154;font-size:16px;margin-right:9px}a{color:#0f3154;font-weight:bold}nav{flex:none;text-align:right;font-size:13px;line-height:1.7}nav b{display:block}
footer{background:#0f3154;color:white;border-radius:9px;display:flex;align-items:center;justify-content:space-between;padding:20px;margin-top:19px;font:24px Anton;break-inside:avoid}
footer a{background:#dc373e;color:white;text-decoration:none;font:bold 15px Inter;padding:14px 20px;border-radius:32px}</style></head><body>
<header><img src="${LOGO}" alt="MyGuestPlayers"><b>${esc(singular(noun).toUpperCase())} MATCHES</b></header><h1>Your ${n} best-fit <em>${esc(name)}</em></h1><aside>${esc(opts.answersLine)}</aside>
${rows}
<footer>Your list is saved online<a href="${esc(opts.listUrl)}">See my matches</a></footer></body></html>`;
}

async function launch() {
  const puppeteer = (await import("puppeteer-core")).default;
  const local = process.env.CHROME_PATH || (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "");
  if (process.platform !== "linux" || process.env.CHROME_PATH) {
    return puppeteer.launch({ executablePath: local, headless: true, args: ["--no-sandbox"] });
  }
  const chromium = (await import("@sparticuz/chromium")).default;
  return puppeteer.launch({ executablePath: await chromium.executablePath(), headless: true, args: chromium.args, defaultViewport: { width: 816, height: 1056 } });
}

/** Renders the list PDF (letter, backgrounds on). Waits for fonts and the crest/logo images. */
export async function renderListPdf(html: string): Promise<Buffer> {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 20_000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const pdf = await page.pdf({ format: "letter", printBackground: true, preferCSSPageSize: true });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
