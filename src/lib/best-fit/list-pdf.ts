// "Find my best fit" list PDF (Neil 2026-12-24; restyled 2026-12-25 to the approved AST PDF design 09/90-91).
// Attached to the list email. Same matches as the saved list page (/best-fit/list), one row each:
// position, crest (or initials badge), name, city, reasons from the data, national rank (blank when the
// guide has none), "See the club" link. No guest-play CTA (Neil: guest play is a later email); the navy
// panel links back to the saved list instead.
//
// Rendering: headless Chromium. On Vercel (Linux) @sparticuz/chromium + puppeteer-core; locally
// CHROME_PATH or the installed Chrome. Fonts and the MGP wordmark are embedded from src/data/best-fit/pdf
// (OFL fonts); crests load from their URLs.
import { readFile } from "fs/promises";
import path from "path";
import { GUIDES, initials, seeLabel, type Match } from "./shared";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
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

let assetCss: Promise<{ css: string; logo: string }> | null = null;
function assets(): Promise<{ css: string; logo: string }> {
  assetCss ??= (async () => {
    const b64 = async (f: string) => (await readFile(path.join(FONT_DIR, f))).toString("base64");
    const [anton, inter, interB, logo] = await Promise.all([b64("Anton.ttf"), b64("Inter_400Regular.ttf"), b64("Inter_700Bold.ttf"), b64("mgp-wordmark.webp")]);
    return {
      css: `@font-face{font-family:Anton;src:url(data:font/ttf;base64,${anton})}@font-face{font-family:Inter;src:url(data:font/ttf;base64,${inter})}@font-face{font-family:Inter;font-weight:700;src:url(data:font/ttf;base64,${interB})}`,
      logo: `data:image/webp;base64,${logo}`,
    };
  })().catch((e) => { assetCss = null; throw e; });
  return assetCss;
}

/** "N1 League clubs" -> ["N1 League ", "clubs"]: the last word of the headline is the red accent. */
function splitName(name: string): [string, string] {
  const i = name.lastIndexOf(" ");
  return i < 0 ? ["", name] : [name.slice(0, i + 1), name.slice(i + 1)];
}

// Approved design (Neil 2026-12-25, AST Approved PDFs 09/90 + 91): one Letter page, MGP wordmark + red
// "CLUB MATCHES." cap, Anton headline with the red last word, answers line, numbered rows (red number,
// crest or navy initials badge, bold name + city, reasons + national rank, link), navy "saved online"
// panel, footer rule with myguestplayers.com and the page number. The text shrinks to fit one page.
const CSS = `*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}@page{size:letter;margin:0}
html,body{margin:0}body{color:#0F3154;font:17px/1.47 Inter,Arial,sans-serif}
article{width:816px;height:1056px;position:relative;background:white;padding:41px 51px;overflow:hidden}
.row{display:flex;align-items:center;justify-content:space-between}
.cap{font:bold .72em/1.42 Inter;letter-spacing:.075em;text-transform:uppercase}
main{margin-top:29px;display:flow-root;overflow-wrap:anywhere}
h1{margin:0 0 .24em;font:normal 3.2em/1.15 Anton,Impact,sans-serif;text-transform:uppercase;text-wrap:balance}
em{color:#DC373E;font-style:normal}
.sub{font-size:1.12em;color:#455e78;margin:0 0 1em}
.m{display:flex;align-items:center;gap:12px;padding:.78em 0;border-bottom:1px solid #d2dfed}
.num{width:37px;flex:none;color:#DC373E;font:normal 1.85em/1.15 Anton,Impact,sans-serif}
.badge{flex:none;width:43px;height:43px;border-radius:50%;display:grid;place-items:center;background:#0F3154;color:white;font-size:.83em;font-weight:700}
img.badge{background:white;border:1px solid #d2dfed;padding:3px;object-fit:contain}
.m>div{flex:1;min-width:0}.m>div>b{font-size:1.08em}.m>div>span{font-size:.89em}
.go{flex:none;font-size:.8em;font-weight:700;white-space:nowrap;text-align:right}.nr{white-space:nowrap}
a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.call{padding:1.1em 1.25em;background:#0F3154;color:white;border-radius:10px;margin:1.15em 0}
footer{position:absolute;bottom:33px;left:51px;right:51px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid #d1deea;font:bold 11px Inter;letter-spacing:1px;padding-top:14px}`;

// Same fit rule as the approved templates (assets/fit.js): shrink the text until main ends above the footer.
const FIT = `window.ready=(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode().catch(()=>{})));
for(const m of document.querySelectorAll('main')){const max=m.parentElement.querySelector('footer').offsetTop-m.offsetTop-18;const size=parseFloat(m.style.fontSize);
const test=()=>m.offsetHeight>max||m.scrollWidth>m.clientWidth+2;const set=n=>m.style.fontSize=n+'px';
if(test()){let l=7,r=size;for(let j=0;j<10;j++){const x=(l+r)/2;set(x);if(test())r=x;else l=x}set(Math.floor(l*10)/10)}}})();`;

export async function listPdfHtml(opts: { guide: string; matches: Match[]; answersLine: string; listUrl: string }): Promise<string> {
  const ui = GUIDES[opts.guide];
  const name = ui?.name ?? "clubs";
  const noun = ui?.noun ?? "clubs";
  const n = opts.matches.length;
  const [lead, last] = splitName(name);
  const { css, logo } = await assets();
  const rows = opts.matches.map((m, i) => {
    const rank = nationalRank(m);
    const badge = m.logo ? `<img class="badge" src="${esc(m.logo)}" alt="">` : `<b class="badge">${esc(initials(m.name))}</b>`;
    const line2 = [m.sub, pdfReasons(m)].filter(Boolean).join(" · ");
    return `<div class="m"><span class="num">${String(i + 1).padStart(2, "0")}</span>${badge}<div><b>${esc(m.name)}${m.place ? ` ${esc(m.place)}` : ""}</b><br><span>${esc(line2)}${rank ? `${line2 ? " " : ""}<b class="nr">National #${esc(rank)}</b>` : ""}</span></div><b class="go"><a href="${esc(m.href)}">${esc(m.cta ?? seeLabel(m.href))} →</a></b></div>`;
  }).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Your best-fit ${esc(name)}</title><style>${css}${CSS}</style></head><body><article>
<div class="row"><img src="${logo}" width="196" alt="MyGuestPlayers"><b class="cap">${esc(singular(noun).toUpperCase())} MATCHES.</b></div>
<main style="font-size:17px"><h1>Your ${n} best-fit ${esc(lead)}<em>${esc(last)}.</em></h1><p class="sub">${esc(opts.answersLine)}</p>${rows}
<div class="call"><div class="row">Your list is saved online<b><a href="${esc(opts.listUrl)}">See my matches</a></b></div></div></main>
<footer><span>myguestplayers.com</span><span>01 / 01</span></footer></article><script>${FIT}</script></body></html>`;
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

/** Renders the list PDF (letter, backgrounds on). Waits for window.ready (fonts, crest images, fit-to-one-page). */
export async function renderListPdf(html: string): Promise<Buffer> {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load", timeout: 20_000 });
    await page.evaluate(async () => { await (window as unknown as { ready?: Promise<unknown> }).ready; await document.fonts.ready; });
    const pdf = await page.pdf({ format: "letter", printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
