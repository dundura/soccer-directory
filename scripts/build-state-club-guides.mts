// Builds one "Find Your Club" PDF per state (50 states + DC; Neil 2026-12-25: "you are supposed to do an ebook for each
// state"), in the approved design of the national book (Downloads/Find Your Club (final)/book: style.css, paper.css,
// fonts and art copied to scripts/state-club-guides/assets). Each PDF: the cover with the state's name, the shared
// pages (welcome, how we built the list, league levels, how to read a club card), the state's clubs, its metro areas,
// nearby states when the state has few or no ranked clubs, and the shared "how to find the right club / questions /
// tryouts / next steps" pages.
//
// Data comes only from the site: getTopClubsByState() (the same data as myguestplayers.com/top-soccer-clubs: the weekly
// national rankings + the club index), plus the website and Director of Coaching lines of the approved national book
// (scripts/state-club-guides/book-club-details.json) for clubs the site has no website for. Nothing is made up.
// North Carolina lists IDF first (LOCAL_PICKS in src/data/top-club-regions.ts).
//
// Also writes a 1200x630 Facebook image per state (--fb-dir), page-1 PNGs (--png-dir, for --png states) and the
// popup cover thumbnail per state (public/guides/find-your-club/covers/<state>.webp).
// Read-only (rankings JSON + read-only DB queries). Run from the repo root:
//   npx tsx --env-file=<.env with DATABASE_URL> scripts/build-state-club-guides.mts [--only=north-carolina,texas]
//     [--fb-dir=<folder>] [--png-dir=<folder> --png=north-carolina,texas,rhode-island]
// Needs Chrome (C:/Program Files/Google/Chrome/Application/chrome.exe) and puppeteer-core (CHROME_PATH /
// PUPPETEER_CORE override the defaults).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { getTopClubsByState, tableLabel, type StateTop, type TopClub } from "../src/lib/top-clubs";
import { loadIndex } from "../src/lib/usys-rankings";
import { norm } from "../src/lib/club-index";
import { STATE_GUIDE_NAMES, stateGuidePublicPath } from "../src/lib/mgp-guide/club/state-pdfs";
import { clubStateSlug } from "../src/lib/mgp-guide/club/sequence";
import { accentVars } from "./state-club-guides/accent";
import { MLS_ACADEMIES, MLS_PILLAR_SLUG, MLS_RANKING_ID } from "../src/data/mls-academies";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const ASSETS = path.join(ROOT, "scripts", "state-club-guides", "assets");
const OUT = path.join(ROOT, "public", "guides", "find-your-club");
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PUPPETEER = process.env.PUPPETEER_CORE || "C:/Users/Neil/projects/sd-bflist/node_modules/puppeteer-core";
const SITE = "https://myguestplayers.com";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const only = arg("only")?.split(",").filter(Boolean);
const fbDir = arg("fb-dir");
const pngDir = arg("png-dir");
const pngStates = new Set(arg("png")?.split(",").filter(Boolean) || []);
/** Page-1 cover thumbnails for the Find Your Club popup (public/guides/find-your-club/covers/<state>.webp, 440x569). */
const COVERS = path.join(ROOT, "public", "guides", "find-your-club", "covers");

/** Clubs per state in the PDF, and per metro area. */
const STATE_ROWS = 25;
const REGION_ROWS = 10;
/** Fewer clubs than this: the guide adds the top clubs of nearby states. */
const FEW = 5;
const NEARBY_ROWS = 5;
/** Nearby states for states with few or no ranked clubs (the approved book's "also look at" list, p27, plus the
 *  small states). */
const NEARBY: Record<string, string[]> = {
  AK: ["WA"], ME: ["NH", "MA"], MT: ["ID", "WA", "UT"], ND: ["MN"], SD: ["NE", "IA", "MN"], VT: ["NH", "MA", "NY"],
  WV: ["VA", "PA", "OH"], WY: ["CO", "UT"], DC: ["MD", "VA"],
  AR: ["TX", "OK", "MO", "TN"], DE: ["PA", "MD", "NJ"], HI: ["CA"], NH: ["MA"], NM: ["TX", "CO", "AZ"], RI: ["MA", "CT"],
  KY: ["OH", "TN", "IN"], NV: ["CA", "UT", "AZ"],
};
/** Metro areas of nearby states that DC families use (the book: "see the Washington, DC and Baltimore region"). */
const NEARBY_REGIONS: Record<string, string[]> = { DC: ["dc-suburbs", "baltimore", "northern-virginia"] };

/** Pro academies (Neil 2026-12-28, NC guide v2: "not include CLT pro academy ... explain it's a pro academy and why
 *  it's not part of the ranking and what it takes to get in", "give its ranking among pro academies"). A free,
 *  invite-only MLS academy is not a club you sign up for, so it comes out of the state ranking and its metro list, and
 *  gets its own box after the state list. Facts checked 2026-12-28 on charlottefootballclub.com (academy FAQ,
 *  Discovery Program, Homestay pages); the place among MLS academies is MyGuestPlayers' own Best MLS Academies 2026-27
 *  ranking (src/data/mls-academies.ts). */
type ProAcademy = {
  match: string; title: string; site: string; body: (c: TopClub | undefined, rankLine: string, intro?: string) => string;
  /** Slug in the MLS academy ranking (src/data/mls-academies.ts), for MLS academies. */
  mls?: string;
  /** The pill on the box (default "PRO ACADEMY"). */
  pill?: string;
  /** The "How it ranks among pro academies" text, for academies outside the MLS ranking. */
  rank?: (c: TopClub, date: string) => string;
};
const PRO_ACADEMIES: Record<string, ProAcademy[]> = {
  NC: [{
    match: "Charlotte FC", mls: "charlotte-fc", title: "Charlotte FC Academy", site: "https://www.charlottefootballclub.com/charlotte-fc-academy",
    body: (_c, rankLine, intro) => `<p>${intro ?? "Charlotte FC is North Carolina's MLS team. Its academy is a pro academy: the club picks its players, and it's free. You can't sign up for it like a club, so it is not in the ranking above."}</p>
<h4>Why it's not in the ranking.</h4><p>Our ranking compares clubs you can try out for and pay to join. A pro academy finds players by scouting and invites them in. So we don't rank it against regular clubs.</p>
<h4>What it is.</h4><ul><li>Free for every selected full-time player.</li><li>Full-time teams at U14, U15, U16 and U18. They play in MLS NEXT's top division, against other pro academies.</li><li>A Discovery Program for U12 and U13: free training two evenings a week. Players stay with their own club.</li><li>Host families (homestay) for some players from farther away.</li><li>It looks for players across North and South Carolina, and sometimes beyond.</li></ul>
<h4>How it ranks among pro academies.</h4><p>${rankLine}</p>
<h4>What it takes to get in.</h4><ol><li>Stand out where you play now. The academy finds most players through scouting.</li><li>Fill out the Player Interest form on the academy's Apply page.</li><li>In U12 or U13? Aim for the Discovery Program. Players get in through scouting, a personal application, the club's youth programs or its training centers.</li><li>Keep at it. No open tryouts are listed, and the club looks at players all year.</li></ol>`,
  }, {
    // Neil 2026-12-28: "yes take carolina core out and give it a box". Facts checked 2026-12-28 on ccfcyouth.com
    // (home, /programs/mls-next/, /tryouts/, /financial-aid/, /about/history/) and the 2024 mlsnextpro.com
    // announcement. The 2024 "free academy" plan is no longer on the club's site: it now lists MLS NEXT tuition.
    match: "Carolina Core FC", title: "Carolina Core FC", site: "https://ccfcyouth.com/programs/mls-next/", pill: "PRO CLUB ACADEMY",
    rank: (c, date) => `It is not an MLS academy, so it is not in our Best MLS Academies 2026-27 ranking. Its U15 Homegrown team was No. 1 in the UpNextAnalytics 2026-27 MLS NEXT preseason power rankings (an independent ranking, not league standings).${c.best ? ` Its best team is No. ${c.best} in the nation (${esc(tableLabel(c.bestTable))}) in the ${esc(date)} national rankings.` : ""}`,
    body: (_c, rankLine) => `<p>Carolina Core FC is the MLS NEXT Pro team in High Point. Its youth club, Carolina Core FC Youth, runs the team's MLS NEXT program. So we show it here with the pro academies, not in the club ranking.</p>
<h4>What it is.</h4><ul><li><b>The pro academy part:</b> MLS NEXT teams for boys U13 to U19. The top teams play in the Homegrown Division, train at Phillips Park next to the pro team, and are evaluated by the pro team's staff.</li><li><b>The club part:</b> Carolina Core FC Youth (once Piedmont Triad FC) is a big community club in High Point and Kernersville, from rec to Girls Academy and National 1 League (N1).</li><li><b>Cost:</b> It is not free. The club lists MLS NEXT tuition of $3,700 a year for Homegrown and $2,800 to $3,200 for the Academy Division, plus uniforms and travel. Need-based aid is available.</li></ul>
<h4>Why it's not in the ranking.</h4><p>Its MLS NEXT teams are the youth arm of a pro team, so we show them with the pro academies instead of ranking them against regular clubs. Its girls and community teams are a regular club you can join.</p>
<h4>How it ranks among pro academies.</h4><p>${rankLine}</p>
<h4>What it takes to get in.</h4><ol><li>Go to an open tryout. Every competitive team, up to MLS NEXT Homegrown, holds open tryouts each spring. MLS NEXT Homegrown goes first, in early March.</li><li>Can't wait? The club also holds MLS NEXT and Girls Academy ID sessions in January. Sign up on its tryouts page.</li><li>Already on another MLS NEXT team? MLS NEXT player movement rules apply.</li><li>Aim for the Homegrown team. That's where the pro team's staff evaluates players.</li></ol>`,
  }],
};
/** Pro academies from another state shown in a state's guide, when the state has none of its own (Neil 2026-12-28,
 *  SC guide v2). Charlotte FC's Homegrown territory is "the states of North Carolina and South Carolina" (academy FAQ). */
type ProNearby = { from: string; match: string; strip: string; intro: string; method: string };
const PRO_NEARBY: Record<string, ProNearby[]> = {
  SC: [{
    from: "NC", match: "Charlotte FC", strip: "A pro academy for South Carolina players.",
    intro: "South Carolina has no MLS team, and none of the clubs in this guide is a pro academy. The nearest is Charlotte FC Academy, run by the MLS team in Charlotte, NC. It counts North and South Carolina as its home area (its Homegrown territory). A pro academy is not a club you sign up for: the club picks its players, and it's free.",
    method: "South Carolina has no pro academy. Charlotte FC Academy, in Charlotte, NC, looks for South Carolina players too. See its box after the state list.",
  }],
};
/** Club name fixes, and clubs listed twice under team names (merged into the club's card with a note). */
const NAME_FIX: Record<string, string> = { "Carolina Elite Socce|SC": "Carolina Elite Soccer Academy (CESA)" };
const MERGED: Record<string, { into: string; note: string }> = {
  "CESA Liberty|SC": { into: "Carolina Elite Soccer Academy (CESA)", note: "Its ECNL teams also play as CESA Liberty and CESA Triumph." },
  "CESA Triumph|SC": { into: "Carolina Elite Soccer Academy (CESA)", note: "Its ECNL teams also play as CESA Liberty and CESA Triumph." },
};
const CARD_NOTE = new Map<string, string>();
const proOf = (code: string, c: TopClub) => (PRO_ACADEMIES[code] || []).find((p) => norm(p.match) === norm(c.name));

/** Website fixes for the state guides, checked 2026-12-28 (the site has no website for these, or an old one). */
const SITE_FIX: Record<string, string> = {
  "Charlotte Soccer Academy|NC": "https://charlottesocceracademy.com/",
  "Wilmington Hammerheads|NC": "https://www.hammerheads.soccer/",
  "Carolina Core FC|NC": "https://ccfcyouth.com/",
  "Carolina Elite Soccer Academy (CESA)|SC": "https://www.carolinaelitesc.com/",
};

// ---------------------------------------------------------------- helpers
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LEAGUE_NAME: Record<string, string> = {
  "MLS NEXT": "MLS NEXT", ECNL: "ECNL", GA: "Girls Academy", N1: "National 1 League (N1)", "ECNL RL": "ECNL RL",
  "GA Aspire": "GA Aspire", "Elite Academy": "Elite Academy", EDP: "EDP", "USYS NL": "National 1 League (N1)",
};
const leagues = (c: TopClub) => [...new Set(c.leagues.map((l) => LEAGUE_NAME[l] || l))].join(", ");
const host = (u: string) => u.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
const ini = (n: string) => n.replace(/\(.*?\)/g, "").split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
const wordKey = (name: string, st: string) => `${norm(name.replace(/[()]/g, " ")).split(" ").filter(Boolean).sort().join(" ")}|${st}`;

const BOOK: Record<string, { website?: string; doc?: string }> = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "state-club-guides", "book-club-details.json"), "utf8"));
const bookBy = new Map<string, { website?: string; doc?: string }>();
for (const [k, v] of Object.entries(BOOK)) { const [n, st] = k.split("|"); bookBy.set(wordKey(n, st), v); }
const bookOf = (c: TopClub) => bookBy.get(wordKey(c.name, c.state));

const dataUri = (file: string, mime: string) => `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
const LOGO = dataUri(path.join(ASSETS, "mgp-logo.png"), "image/png");
const KIT = dataUri(path.join(ASSETS, "kit0.jpg"), "image/jpeg");
const GAME = dataUri(path.join(ASSETS, "game.jpg"), "image/jpeg");

// Crests: small (120 px) webp data URIs, cached on disk between runs.
const sharp = require("sharp") as typeof import("sharp");
const CACHE = path.join(os.tmpdir(), "state-club-guides-crests");
fs.mkdirSync(CACHE, { recursive: true });
const crestMemo = new Map<string, Promise<string | null>>();
function crest(src: string): Promise<string | null> {
  if (!src) return Promise.resolve(null);
  if (!crestMemo.has(src)) crestMemo.set(src, (async () => {
    const f = path.join(CACHE, `${Buffer.from(src).toString("base64url").slice(-120)}.webp`);
    try {
      if (!fs.existsSync(f)) {
        let buf: Buffer;
        if (/^https?:\/\//.test(src)) {
          const r = await fetch(src, { signal: AbortSignal.timeout(15000) });
          if (!r.ok) return null;
          buf = Buffer.from(await r.arrayBuffer());
        } else if (src.startsWith("/")) {
          const p = path.join(ROOT, "public", decodeURIComponent(src.split("?")[0]));
          if (!fs.existsSync(p)) return null;
          buf = fs.readFileSync(p);
        } else return null;
        await sharp(buf, { density: 150 }).resize(120, 120, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } }).webp({ quality: 82 }).toFile(f);
      }
      return dataUri(f, "image/webp");
    } catch { return null; }
  })());
  return crestMemo.get(src)!;
}
const crestHtml = async (c: TopClub) => {
  const d = await crest(c.crest);
  return d ? `<img class="crest" src="${d}" alt="">` : `<u>${esc(ini(c.name))}</u>`;
};

// ---------------------------------------------------------------- accent color per state (Neil 2026-12-25)
// The red accent of the approved design becomes the state's university color (accent-colors.json). Navy stays the
// base. Readable variants keep AA contrast: --acc-h (headings/numbers on white, 3:1 large text), --acc-d (on navy,
// 3:1), --acc-on (text on the color: white or navy, 4.5:1, else the fill is adjusted), --acc-l (light tint).
const accentCss = (code: string) => {
  const v = accentVars(code);
  return `:root{--r:${v.acc};--acc:${v.acc};--acc-on:${v.on};--acc-h:${v.h};--acc-d:${v.d};--acc-l:${v.l}}
em,.red{color:var(--acc-h)}.call em{color:#fff}
header:before{background:var(--acc)}
.inside i{color:var(--acc-h)}.inside li::marker{color:var(--acc-h)}
.rose{background:var(--acc-l);border-left-color:var(--acc)}.rose h3{color:var(--acc-h)}
.strip{border-left-color:var(--acc-d)}
mark{background:var(--acc);color:var(--acc-on)}
.inside .best{background:var(--acc);color:var(--acc-on)}
.details>div.nat{display:table;margin:.3em 0 .15em;padding:.15em .6em;border-radius:5px;background:var(--acc-l);border-left:3px solid var(--acc)}
.details>div.nat:before,.details>div.nat+div:before{content:none;display:none}
.cover .copy:before{background:var(--acc-d)}.cover .copy b{color:var(--acc-d)}.cover p{border-left-color:var(--acc)}`;
};

// ---------------------------------------------------------------- page parts (markup of the approved book)
const header = (label: string) => `<header><img src="${LOGO}" width="135" alt="MyGuestPlayers"><span>${esc(label)}</span></header>`;
const footer = `<footer><img src="${LOGO}" width="112" alt="MyGuestPlayers"><a style="margin-left:18px;margin-right:auto;color:#0f3154;text-decoration:none" href="${SITE}">myguestplayers.com</a><span class="pg"></span></footer>`;
const page = (cls: string, label: string, main: string, mainStyle = "") =>
  `<article class="inside ${cls}">${header(label)}<main${mainStyle ? ` style="${mainStyle}"` : ""}>${main}</main>${footer}</article>`;
const BOOK_LABEL = "Find Your Club.";

const place = (c: TopClub) => (c.city ? `${c.city}, ${c.state}` : c.state);
async function clubCard(c: TopClub, n: number): Promise<string> {
  const b = bookOf(c);
  const site = SITE_FIX[`${c.name}|${c.state}`] || c.website || b?.website || "";
  const lines: string[] = [];
  if (c.localPick) lines.push(`<div>Local pick. Listed first by MyGuestPlayers. Not placed by the ranking count.</div>`);
  if (c.leagues.length) lines.push(`<div><b>Leagues:</b> ${esc(leagues(c))}</div>`);
  const cardNote = CARD_NOTE.get(`${c.name}|${c.state}`);
  if (cardNote) lines.push(`<div>${esc(cardNote)}</div>`);
  // Each guide is its state's own ranking; national ranking info is a callout, only when the club has it.
  if (c.ranked) lines.push(`<div class="nat"><b>Nationally ranked:</b> ${c.ranked} ${c.ranked === 1 ? "team" : "teams"} (boys ${c.boys}, girls ${c.girls}) · top national team No. ${c.best} (${esc(tableLabel(c.bestTable))})</div>`);
  if (site) lines.push(`<div><b>Website:</b> <a href="${esc(site)}">${esc(host(site))}</a></div>`);
  if (b?.doc) lines.push(`<div><b>Director of Coaching:</b> ${esc(b.doc)}</div>`);
  const name = `<a href="${esc(c.href.startsWith("/") ? SITE + c.href : c.href)}" style="text-decoration:none">${esc(c.name)}</a>`;
  return `<div class="club"><i>${n}.</i>${await crestHtml(c)}<div class="details"><strong>${name} <span>- ${esc(place(c))}</span>${c.localPick ? " <mark>LOCAL PICK</mark>" : ""}</strong>${lines.join("")}</div></div>`;
}
async function miniCard(c: TopClub, n: number): Promise<string> {
  const r = c.localPick ? "<div><mark>LOCAL PICK</mark></div>" : c.ranked ? `<div class="nat"><b>Nationally ranked:</b> ${c.ranked} ${c.ranked === 1 ? "team" : "teams"}</div>` : "";
  return `<div class="club"><i>${n}.</i>${await crestHtml(c)}<div class="details"><strong>${esc(c.name)} <span>- ${esc(place(c))}</span></strong>${r}</div></div>`;
}
/** A flow of items the browser splits into as many pages as it needs. */
const flow = (cls: string, label: string, size: string, items: string[]) =>
  `<section class="flow" data-cls="${cls}" data-label="${esc(label)}" data-size="${size}">${items.join("")}</section>`;

// ---------------------------------------------------------------- pro academies (taken out of the ranking, own box)
const PRO = new Map<string, TopClub[]>();
const PRO_REGION = new Map<string, ProAcademy[]>();
/** "X is a pro academy, so it isn't ranked..." / "X and Y are pro academies, so they aren't ranked...". */
const proNote = (ps: ProAcademy[]) => {
  const names = ps.map((p) => esc(p.title));
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
  return ps.length > 1
    ? `${list} are pro academies, so they aren't ranked. See their boxes after the state list.`
    : `${list} is a pro academy, so it isn't ranked. See its box after the state list.`;
};
async function proBox(s: StateTop, c: TopClub, date: string, home = s.code, intro?: string): Promise<string> {
  const p = proOf(home, c)!;
  const a = p.mls ? MLS_ACADEMIES.find((x) => x.club === p.mls) : undefined;
  const rankUrl = `${SITE}/blog/${MLS_PILLAR_SLUG}#${MLS_RANKING_ID}`;
  const rankLine = p.rank ? p.rank(c, date) : (a
    ? `No. ${a.rank} of ${MLS_ACADEMIES.length} MLS academies in the MyGuestPlayers <a href="${rankUrl}">Best MLS Academies 2026-27</a> ranking. It averages four published numbers: Homegrown signings, Homegrown players on the MLS roster, MLS NEXT Cup finals and boys teams in the national top 25.`
    : "")
    + (c.best ? ` Its best team is No. ${c.best} in the nation (${esc(tableLabel(c.bestTable))}) in the ${esc(date)} national rankings.` : "");
  return `<div class="pro"><div class="club"><img class="crest" src="${(await crest(c.crest)) || ""}" alt=""><div class="details"><strong>${esc(p.title)} <span>- ${esc(place(c))}</span> <mark>${esc(p.pill || "PRO ACADEMY")}</mark></strong><div><b>Website:</b> <a href="${esc(p.site)}">${esc(host(p.site))}</a></div></div></div>${p.body(c, rankLine, intro)}</div>`;
}

// ---------------------------------------------------------------- one state's book
type Ctx = { s: StateTop; byCode: Map<string, StateTop>; date: string };
/** The name in the guide's copy ("Washington, DC" reads better than "District of Columbia"). */
const shown = (s: StateTop) => (s.code === "DC" ? "Washington, DC" : s.name);

function cover(s: StateTop, hasRegions: boolean, few: boolean): string {
  const copy = few
    ? `The top clubs<br>in the state,<br>nearby states<br><b>and how to<br>pick one.</b>`
    : hasRegions
      ? `The top clubs<br>in the state, the<br>big metro areas<br><b>and how to<br>pick one.</b>`
      : `The top clubs<br>in the state<br><b>and how to<br>pick one.</b>`;
  return `<article id="page1">${header("FREE GUIDE FROM MYGUESTPLAYERS")}<main class="cover" style="font-size:17px"><style>
.cover h1{font:normal 69px/1.13 Anton;white-space:nowrap;text-wrap:nowrap}
.cover h1 strong{display:block;font:normal 104px/1.15 Anton;margin-bottom:7px}
.cover .hero{position:relative;height:348px;overflow:hidden;background:#0f3154;margin-top:32px}
.hero img{position:absolute;top:0;height:100%;right:-137px}
/* Everything blends (Neil 2026-12-25): solid navy behind the copy, then a long smooth fade into the photo. */
.hero:after{content:"";position:absolute;inset:-1px;background:linear-gradient(90deg,#0f3154 0%,#0f3154 36%,rgba(15,49,84,.9) 42%,rgba(15,49,84,.62) 50%,rgba(15,49,84,.3) 59%,rgba(15,49,84,.1) 67%,rgba(15,49,84,0) 75%)}
.copy{position:relative;z-index:1;color:white;font:33px/1.18 Anton;text-transform:uppercase;padding:44px 0 0 25px}
.copy:before{content:"";display:block;width:43px;height:6px;background:var(--acc-d);margin-bottom:18px}
.copy b{font-weight:400;color:var(--acc-d)}
.cover p{font:20px/1.48 Inter;margin:28px 0 0;padding:22px 24px;background:#f2f5f8;border-left:5px solid var(--acc)}
.three .hero{height:296px;margin-top:22px}.three .hero img{right:-40px}.three.cover h1 strong{margin-bottom:0}.three p{margin-top:20px;padding:16px 22px;font-size:18px}
</style>
<h1 class="fit"><strong>Find Your <em>Club:</em></strong>${s.rankedClubs ? "Top-Ranked" : "Top"} Youth Soccer<br>Clubs in <em class="st">${esc(shown(s))}.</em></h1>
<div class="hero"><img src="${KIT}" alt=""><div class="copy">${copy}</div></div>
<p>Built from public information, this list is a starting point to help your search. <b>It is not a measure of player development or coaching.</b></p></main>${footer}</article>`;
}

function welcome(s: StateTop, hasRegions: boolean, few: boolean): string {
  const S = esc(shown(s));
  const what = `It ranks the clubs in ${S} against each other${hasRegions ? ", and lists the top clubs in its big metro areas" : ""}. When a club also has teams in the national rankings, its card says so.`
    + (s.listSources.length ? ` Where the rankings have few ${S} clubs, it adds clubs from the state's member club list.` : "")
    + (few ? " It also shows the top clubs in nearby states." : "");
  return page("welcome", BOOK_LABEL, `<h1>A starting point for your <em>search.</em></h1><p>Hi, I'm Neil Crawford. I'm a soccer dad, and I know how hard it is to pick a club. There are so many names. Every club says it is the right one. And most of us don't know where to start.</p><p>So we made this guide. ${what} It shows each club's leagues, website and, when the club posts it, the Director of Coaching. Then it walks you through how to find the right club for your child.</p><div class="panel dark"><h3>Please read this first.</h3>This list is built from public information: published game results and team rankings. It is not a measure of player development, coaching quality or fit. It is one way to look at clubs, not the only way. A club that is not on this list may be a better place for your child.</div><div class="panel rose"><h3>Small clubs can be the right fit.</h3>Rankings favor big clubs with many teams. Small and local clubs often give more playing time, closer coaching and a lower cost. For many kids, that is the better fit. Small club? Send us your info, and we may feature you: <a href="${SITE}/contact">myguestplayers.com/contact</a></div><p>Neil Crawford, soccer dad and founder, MyGuestPlayers and Anytime Soccer Training</p>`);
}

const sourceText = (s: StateTop) => s.listSources.map((x) => esc(x.label)).join(" and ");
function method(s: StateTop, date: string, hasRegions: boolean): string {
  const nc = (s.code === "NC" ? `<li>In North Carolina, IDF is our local pick and is listed first; the rest follow the public-information ranking.</li>` : "")
    + (PRO_ACADEMIES[s.code] ? `<li>${proNote(PRO_ACADEMIES[s.code])}</li>` : "")
    + (PRO_NEARBY[s.code] || []).map((e) => `<li>${esc(e.method)}</li>`).join("");
  return page("method", BOOK_LABEL, `<h1>How we built this <em>list.</em></h1><p>This list is built from public information: published game results and team rankings. It is not a measure of player development or coaching. Here is exactly how we did it.</p><div class="step"><i>Step 1.</i><div><h3>We started with the national rankings.</h3>We used the National Youth Soccer Rankings (usysrankings.com), the same rankings you can see on MyGuestPlayers. They rank teams from their game results. There are 12 tables: boys and girls, U13, U14, U15, U16, U17 and U19. This guide uses the rankings dated ${esc(date)}.</div></div><div class="step"><i>Step 2.</i><div><h3>We ranked the clubs in ${esc(shown(s))}.</h3>We counted how many of each ${esc(shown(s))} club's teams show up in those 12 tables, and ranked the clubs against each other. The more ranked teams a club has, the higher it is in the state.</div></div><div class="step"><i>Step 3.</i><div><h3>We broke ties.</h3>If two clubs had the same number of ranked teams, the club with the higher-ranked best team went first. If they were still tied, we looked at the highest league the club plays in. Clubs with no ranked teams come next, by league level.</div></div>${s.listSources.length
    ? `<div class="step"><i>Step 4.</i><div><h3>We added clubs from the member list.</h3>Some ${esc(shown(s))} clubs have no teams in the rankings. We list them after the ranked clubs, from ${sourceText(s)}: league clubs first, then competitive clubs, then A to Z.</div></div>`
    : `<div class="step"><i>Step 4.</i><div><h3>We kept it to ${esc(shown(s))}.</h3>Each club is listed in the state where it is based. This guide shows up to ${STATE_ROWS} clubs.${hasRegions ? ` The metro area pages use the same ranking, with only the clubs in that area.` : ""}</div></div>`}<h3>A few honest notes.</h3><li>When a club has teams in the national rankings, its card shows how many and its best one. </li><li>Big clubs with many teams have an edge. A small club with one great team won't rank high here. </li><li>A ranking is about game results. It doesn't tell you about coaching, playing time, cost or fit. </li><li>Some clubs don't list a city, so they are in the state list but not in a metro area. </li><li>Rankings change every week. This is a snapshot. </li>${nc}<div class="panel rose"><h3>We may have missed great clubs.</h3>This is one way to look at it. If we got something wrong, or your club should be here, tell us: <a href="${SITE}/contact">myguestplayers.com/contact</a></div>`, PRO_ACADEMIES[s.code] || PRO_NEARBY[s.code] ? "font-size: 14.6px;" : "font-size: 15.4px;");
}

const LEVELS_PAGE = page("levels", BOOK_LABEL, `<h1>The league levels, made <em>simple.</em></h1><p>You'll see these names on every club card. Here's what each one means.</p><div class="step"><i>1.</i><div><h3>MLS NEXT (boys)</h3>Run by Major League Soccer. The top level is the Homegrown Division. MLS NEXT Academy Division is the next level.</div></div><div class="step"><i>2.</i><div><h3>ECNL (girls and boys) The Elite Clubs National League. ECNL Regional League (ECNL RL)</h3>is its regional level, often a club's second team.</div></div><div class="step"><i>3.</i><div><h3>Girls Academy (GA) (girls)</h3>A national girls league. GA Aspire is its regional level.</div></div><div class="step"><i>4.</i><div><h3>National 1 League (N1) (girls and boys)</h3>New for 2026-27. It brings together US Club Soccer's old National Premier Leagues and US Youth Soccer's National League into one league.</div></div><div class="step"><i>5.</i><div><h3>Elite Academy (EA) (boys)</h3>A boys league with conferences around the country.</div></div><div class="panel rose"><h3>Higher league does not mean better fit.</h3>The right level is the one where your child plays, learns and wants to come back.</div>`);

async function sample(c: TopClub): Promise<string> {
  const site = SITE_FIX[`${c.name}|${c.state}`] || c.website || bookOf(c)?.website;
  return page("sample", BOOK_LABEL, `<h1>How to read a club <em>card.</em></h1>${await clubCard(c, 1)}<div class="explain"><i>↳</i>The number is the club's place in the state.</div><div class="explain"><i>↳</i>Club name and city.</div><div class="explain"><i>↳</i>Leagues: the leagues the club's teams play in.</div>${c.ranked ? `<div class="explain"><i>↳</i>Nationally ranked: how many of the club's teams are in the national rankings, and where its best team sits in the nation.</div>` : ""}${site ? `<div class="explain"><i>↳</i>Website: the club's own site. Start here for tryouts, costs and staff.</div>` : ""}<div class="explain"><i>↳</i>Director of Coaching: the person who leads the coaching, when the club posts it.</div><div class="panel rose"><h3></h3>No Website or Director of Coaching line means we couldn't find one. Ask the club.</div>`);
}

const PLAN_PAGE = page("plan", BOOK_LABEL, `<h1>How to find the right <em>club.</em></h1><p>A list is only the first step. Here is a simple plan to find the club that fits your child.</p><div class="step"><i>Step 1.</i><div><h3>Start with your child.</h3>How old are they? What level do they play now? What do they want from soccer? How much time can your family give to practice and travel?</div></div><div class="step"><i>Step 2.</i><div><h3>Make a list.</h3>Use the club cards in this guide. Then search clubs near you at <a href="${SITE}/clubs">myguestplayers.com/clubs</a>. Ask other parents and your child's coach which clubs they like, and why.</div></div><div class="step"><i>Step 3.</i><div><h3>Pick three.</h3>Choose three clubs with a drive you can make a few times a week and a level that fits your child today.</div></div><div class="step"><i>Step 4.</i><div><h3>Read each club's website.</h3>Look for the Director of Coaching, the teams in your child's age group, the leagues, the costs and the tryout dates.</div></div><div class="step"><i>Step 5.</i><div><h3>Watch a practice or a game.</h3>You can learn a lot in one hour. Do the players look busy and happy? How does the coach talk to them?</div></div><div class="step"><i>Step 6.</i><div><h3>Try it before you say yes.</h3>Ask if your child can guest play or join a practice. Find guest play chances at <a href="${SITE}/guest-play">myguestplayers.com/guest-play</a>.</div></div><div class="step"><i>Step 7.</i><div><h3>Decide as a family.</h3>Ask your child how it felt. It's OK to choose the smaller club. It's OK to change next year.</div></div>`, "font-size: 16.9px;");

const CHECKLIST_PAGE = page("checklist", BOOK_LABEL, `<h1>8 questions to ask any <em>club.</em></h1><p>These come from our free ebook, 20 Questions to Ask Before Choosing a Club. Print this page and bring it to tryouts.</p><div class="question">1. How will you help my child improve, and how will we know it's working?</div><div class="question">2. How do you want your teams to play?</div><div class="question">3. How do you decide who gets to play in games?</div><div class="question">4. How are players evaluated and placed on teams?</div><div class="question">5. What will the whole season cost our family?</div><div class="question">6. How long do your coaches stay, and how many players come back each year?</div><div class="question">7. What is your policy on guest playing?</div><div class="question">8. What should my child practice at home?</div><div class="panel rose"><h3>Want all 20 questions?</h3>Get the free ebook: <a href="https://anytime-soccer.com/20-questions-every-parent-should-ask">anytime-soccer.com/20-questions-every-parent-should-ask</a></div>`, "font-size: 17.4px;");

const TRYOUTS_PAGE = page("tryouts", BOOK_LABEL, `<h1>When do tryouts <em>happen?</em></h1><p>Many clubs hold tryouts in late spring or early summer for the next season. Some top programs pick players earlier, and some add players all year. Every club is different, so check each club's website and sign up for their emails.</p><div class="panel dark"><h3></h3>Tip: Find tryouts near you at <a href="${SITE}/tryouts">myguestplayers.com/tryouts</a>.</div><img class="scene" src="${GAME}"><div class="panel rose"><h3>A few warning signs.</h3><li>You can't get a clear answer about cost. </li><li>The club promises college or pro results. </li><li>Nobody can tell you who will coach your child. </li><li>You feel rushed to sign before you can see a practice.</li></div>`);

const closing = (s: StateTop, date: string) => page("closing", BOOK_LABEL, `<h1>Your next <em>steps.</em></h1><p>Use these free MyGuestPlayers pages to keep going.</p><div class="option">The top clubs in ${esc(shown(s))}, online: <a href="${SITE}/top-soccer-clubs#${s.slug}">myguestplayers.com/top-soccer-clubs</a></div><div class="option">Club search: <a href="${SITE}/clubs?state=${s.code}">myguestplayers.com/clubs</a></div><div class="option">Tryouts near you: <a href="${SITE}/tryouts">myguestplayers.com/tryouts</a></div><div class="option">National rankings: <a href="${SITE}/rankings">myguestplayers.com/rankings</a></div><div class="option">Guest play chances: <a href="${SITE}/guest-play">myguestplayers.com/guest-play</a></div><div class="panel rose"><h3>Small clubs matter.</h3>Rankings favor big clubs. A small, local club can be the best fit for your child. Small club? Send us your info: <a href="${SITE}/contact">myguestplayers.com/contact</a></div><a class="best" href="${SITE}/best-fit">Find my best fit</a><p>Thanks for reading. - Neil Crawford</p><div class="panel grey"><h3></h3>Built from public information (National Youth Soccer Rankings, ${esc(date)}${s.listSources.length ? `; member club lists: ${s.listSources.map((x) => `${esc(x.label)}, ${esc(x.url.replace(/^https?:\/\//, ""))}`).join("; ")}` : ""}). Not a measure of player development or coaching. Rankings change every week.</div>`);

async function stateBook({ s, byCode, date }: Ctx): Promise<{ html: string; note: string }> {
  const S = esc(shown(s));
  // Few clubs with ranking data: nearby states' top clubs are added after the state's own list, as an extra.
  const few = s.rankedClubs < FEW;
  const near = few ? (NEARBY[s.code] || []).map((c) => byCode.get(c)!).filter((n) => n && n.clubs.length) : [];
  const nearRegions = (NEARBY_REGIONS[s.code] || []).flatMap((slug) => near.flatMap((n) => n.regions.filter((r) => r.slug === slug)));
  const hasRegions = s.regions.length > 0;
  const example = s.clubs.find((c) => !c.localPick && c.ranked) || s.clubs.find((c) => !c.localPick) || s.clubs[0];

  const parts: string[] = [cover(s, hasRegions, few), welcome(s, hasRegions, few), method(s, date, hasRegions), LEVELS_PAGE, await sample(example)];

  const items: string[] = [`<div class="strip">${S}.</div>`];
  if (s.clubs[0]?.localPick) items.push(`<aside>Local pick. IDF (Inter Development Fútbol) in Cary is our local pick, so we list it first. The other clubs follow the public-information ranking.</aside>`);
  if (!s.rankedClubs && s.listSources.length) items.push(`<aside>No ${S} teams are in the national rankings this week. So these clubs come from ${sourceText(s)}: league clubs first, then competitive clubs, then A to Z.</aside>`);
  let listedNote = !s.rankedClubs;
  for (const [i, c] of s.clubs.entries()) {
    if (c.listed && !listedNote) { items.push(`<aside>The next clubs have no teams in this week's rankings. They come from ${sourceText(s)}: league clubs first, then competitive clubs, then A to Z.</aside>`); listedNote = true; }
    items.push(await clubCard(c, i + 1));
  }
  if (s.totalClubs > s.clubs.length) items.push(`<aside>Showing the top ${s.clubs.length} of ${s.totalClubs} clubs. See more clubs in ${S}: <a href="${SITE}/clubs?state=${s.code}">myguestplayers.com/clubs</a></aside>`);
  const pros = PRO.get(s.code) || [];
  for (const [i, c] of pros.entries()) {
    if (i === 0) items.push(`<div class="strip">${pros.length > 1 ? "Pro academies" : "A pro academy"} in ${S}.</div>`);
    items.push(await proBox(s, c, date));
  }
  for (const e of PRO_NEARBY[s.code] || []) {
    const c = (PRO.get(e.from) || []).find((x) => norm(x.name) === norm(e.match));
    if (c) items.push(`<div class="strip">${esc(e.strip)}</div>`, await proBox(s, c, date, e.from, e.intro));
  }
  for (const n of near) {
    items.push(`<div class="strip">Nearby: ${esc(n.name)}.</div>`);
    for (const [i, c] of n.clubs.slice(0, NEARBY_ROWS).entries()) items.push(await clubCard(c, i + 1));
  }
  for (const r of nearRegions) {
    items.push(`<div class="strip">${esc(r.name)}.</div>`);
    for (const [i, c] of r.clubs.entries()) items.push(await miniCard(c, i + 1));
  }
  parts.push(flow("directory state", near.length ? `Top clubs in and near ${shown(s)}.` : `Top clubs in ${shown(s)}.`, "13.6px", items));

  if (hasRegions) {
    const items: string[] = [];
    for (const r of s.regions) {
      items.push(`<div class="strip">${esc(r.name)}.</div>`);
      for (const [i, c] of r.clubs.entries()) items.push(await miniCard(c, i + 1));
      const out = PRO_REGION.get(`${s.code}|${r.slug}`);
      if (out) items.push(`<aside>${proNote(out)}</aside>`);
      if (r.total > r.clubs.length) items.push(`<aside>${r.total} clubs in this area on our list. See them all at <a href="${SITE}/top-soccer-clubs#${r.anchor}">myguestplayers.com/top-soccer-clubs</a></aside>`);
    }
    parts.push(flow("directory metro", `Metro areas in ${shown(s)}.`, "13px", items));
  }

  parts.push(PLAN_PAGE, CHECKLIST_PAGE, TRYOUTS_PAGE, closing(s, date));

  const css = ["style.css", "paper.css"].map((f) => fs.readFileSync(path.join(ASSETS, f), "utf8")).join("\n")
    .replace(/url\(([\w.]+\.ttf)\)/g, (_, f) => `url(${pathToFileURL(path.join(ASSETS, f)).href})`);
  const extra = `.pro{margin:.6em 0;padding:.2em 1.1em .8em;border:2px solid #0f3154;border-radius:8px;background:#f7f9fb;font-size:.97em;line-height:1.36}.pro .club{border:0;padding:.5em 0 .1em}.pro h4{margin:.65em 0 .15em;font-size:1.06em;color:#0f3154}.pro p{margin:.2em 0}.pro ul,.pro ol{margin:.2em 0;padding-left:1.3em}.pro li{margin:.08em 0}\n.directory aside{margin:.5em 0}.metro .club{padding:.4em .52em}.details a{text-decoration:none}.flow{display:none}\n${accentCss(s.code)}`;
  const title = `Find Your Club: ${s.rankedClubs ? "Top-Ranked" : "Top"} Youth Soccer Clubs in ${shown(s)}.`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}\n${extra}</style></head><body>${parts.join("")}<script>${PAGINATE}</script></body></html>`;
  const listed = s.clubs.filter((c) => c.listed).length;
  const note = [listed ? `${listed} from member lists` : "", near.length ? `+ nearby ${near.map((n) => n.code).join(", ")}` : ""].filter(Boolean).join(", ");
  return { html, note };
}

// Runs in Chrome: split each .flow into pages (strips never end a page), number the footers, fit the cover title.
const PAGINATE = `(() => {
  const tpl = (cls, label, size) => {
    const a = document.createElement('article'); a.className = 'inside ' + cls;
    a.innerHTML = document.querySelector('article.inside header').outerHTML.replace(/<span>.*<\\/span>/, '<span></span>') + '<main style="font-size:' + size + '"></main>' + document.querySelector('article footer').outerHTML;
    a.querySelector('header span').textContent = label; return a;
  };
  for (const f of [...document.querySelectorAll('section.flow')]) {
    const items = [...f.children]; let a = null, m = null;
    const fresh = () => { a = tpl(f.dataset.cls, f.dataset.label, f.dataset.size); f.before(a); m = a.querySelector('main'); };
    const over = () => m.getBoundingClientRect().bottom > a.querySelector('footer').getBoundingClientRect().top - 10;
    fresh();
    for (let i = 0; i < items.length; i++) {
      const el = items[i]; m.appendChild(el);
      if (over() && m.children.length > 1) {
        const moved = [el]; m.removeChild(el);
        while (m.lastElementChild && m.lastElementChild.classList.contains('strip')) moved.unshift(m.removeChild(m.lastElementChild));
        fresh(); for (const x of moved) m.appendChild(x);
      }
    }
    f.remove();
  }
  document.querySelectorAll('article').forEach((a, i) => { const s = a.querySelector('footer .pg'); if (s) s.textContent = String(i + 1).padStart(2, '0'); });
  const h = document.querySelector('h1.fit');
  if (h) {
    const st = h.querySelector('.st');
    if (st.getBoundingClientRect().right > h.getBoundingClientRect().right + 1) { st.before(document.createElement('br')); h.closest('main').classList.add('three'); }
    let px = 69; while (st.getBoundingClientRect().right > h.getBoundingClientRect().right + 1 && px > 30) { px -= 1; h.style.fontSize = px + 'px'; }
  }
  window.__ready = true;
})();`;

// 1200x630 Facebook image, in the cover's design.
const fbHtml = (s: StateTop) => {
  const css = fs.readFileSync(path.join(ASSETS, "style.css"), "utf8").split("\n").slice(0, 3).join("\n")
    .replace(/url\(([\w.]+\.ttf)\)/g, (_, f) => `url(${pathToFileURL(path.join(ASSETS, f)).href})`);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#fff;color:#0f3154;font-family:Inter}
.wrap{position:relative;width:1200px;height:630px;padding:46px 56px}
.top{display:flex;align-items:center;gap:14px;font:bold 15px Inter;letter-spacing:1.8px}
.top:before{content:'';width:36px;height:6px;background:${accentVars(s.code).acc};order:-1}
.top span{margin-left:auto;color:#536881}
h1{position:relative;z-index:2;margin-top:46px;font:normal 64px/1.1 Anton;text-transform:uppercase;width:640px}
h1 em{color:${accentVars(s.code).h};font-style:normal}
.tag{position:relative;z-index:2;display:inline-block;margin-top:30px;background:${accentVars(s.code).acc};color:${accentVars(s.code).on};font:normal 34px/1 Anton;text-transform:uppercase;padding:14px 28px;border-radius:40px}
.hero{position:absolute;right:56px;top:118px;bottom:46px;width:470px;overflow:hidden;background:#0f3154;border-radius:12px}
.hero img{position:absolute;height:100%;right:-60px}
.hero:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0f3154 0%,#0f3154cc 12%,#0f315433 30%,transparent 45%)}
.foot{position:absolute;left:56px;bottom:40px;font:bold 20px Inter;color:#0f3154}
</style></head><body><div class="wrap"><div class="top"><img src="${LOGO}" width="190" alt="MyGuestPlayers"><span>FREE GUIDE FROM MYGUESTPLAYERS</span></div>
<h1 class="fit">${s.rankedClubs ? "Top-ranked" : "Top"} youth soccer clubs in <em style="white-space:nowrap">${esc(shown(s))}.</em></h1><div class="tag">Free guide.</div>
<div class="hero"><img src="${KIT}" alt=""></div><div class="foot">myguestplayers.com</div></div>
<script>const h=document.querySelector('h1');let px=64;while(h.scrollHeight>300&&px>36){px--;h.style.fontSize=px+'px'}window.__ready=true</script></body></html>`;
};

// ---------------------------------------------------------------- main
// Extra rows so a state still shows STATE_ROWS clubs after its pro academies come out.
const [states, idx] = await Promise.all([getTopClubsByState({ stateRows: STATE_ROWS + 5, regionRows: REGION_ROWS + 5 }), loadIndex()]);
for (const s of states) {
  // Name fixes and team-name duplicates first (club objects are shared by the state list and its metro lists).
  for (const c of s.clubs) { const f = NAME_FIX[`${c.name}|${c.state}`]; if (f) c.name = f; }
  const merged = s.clubs.filter((c) => MERGED[`${c.name}|${c.state}`]);
  for (const c of merged) { const m = MERGED[`${c.name}|${c.state}`]; CARD_NOTE.set(`${m.into}|${c.state}`, m.note); }
  if (merged.length) {
    s.clubs = s.clubs.filter((c) => !merged.includes(c));
    s.totalClubs -= merged.length;
    for (const r of s.regions) { const n = r.clubs.length; r.clubs = r.clubs.filter((c) => !merged.includes(c)); r.total -= n - r.clubs.length; }
  }
  const order = (c: TopClub) => (PRO_ACADEMIES[s.code] || []).indexOf(proOf(s.code, c)!);
  const pros = s.clubs.filter((c) => proOf(s.code, c)).sort((x, y) => order(x) - order(y));
  if (pros.length) PRO.set(s.code, pros);
  s.clubs = s.clubs.filter((c) => !proOf(s.code, c)).slice(0, STATE_ROWS);
  s.totalClubs -= pros.length;
  s.rankedClubs -= pros.filter((c) => c.ranked > 0).length;
  for (const r of s.regions) {
    const out = r.clubs.map((c) => proOf(s.code, c)).filter((p): p is ProAcademy => !!p);
    if (out.length) PRO_REGION.set(`${s.code}|${r.slug}`, out);
    r.clubs = r.clubs.filter((c) => !proOf(s.code, c)).slice(0, REGION_ROWS);
    r.total -= out.length;
  }
}
const date = idx.updated ? idx.updated.replace(/ at .*$/, "") : "this week";
if (states.length !== STATE_GUIDE_NAMES.length || states.some((s, i) => s.name !== STATE_GUIDE_NAMES[i] || s.slug !== clubStateSlug(s.name))) {
  throw new Error("state list differs from STATE_GUIDE_NAMES (src/lib/mgp-guide/club/state-pdfs.ts)");
}
const byCode = new Map(states.map((s) => [s.code, s]));
fs.mkdirSync(OUT, { recursive: true });
if (fbDir) fs.mkdirSync(fbDir, { recursive: true });
if (pngDir) fs.mkdirSync(pngDir, { recursive: true });
fs.mkdirSync(COVERS, { recursive: true });

const puppeteer = require(PUPPETEER);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--allow-file-access-from-files"] });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "state-guides-"));
const report: string[] = [];
try {
  for (const s of states) {
    if (only && !only.includes(s.slug)) continue;
    const { html, note } = await stateBook({ s, byCode, date });
    const file = path.join(tmp, `${s.slug}.html`);
    fs.writeFileSync(file, html);
    const pg = await browser.newPage();
    await pg.goto(pathToFileURL(file).href, { waitUntil: "load" });
    await pg.waitForFunction("window.__ready === true");
    await pg.evaluate("document.fonts.ready");
    const pages = await pg.evaluate("document.querySelectorAll('article').length");
    const pdf = path.join(ROOT, "public", stateGuidePublicPath(s.slug));
    await pg.pdf({ path: pdf, format: "letter", printBackground: true, preferCSSPageSize: true, tagged: false });
    {
      // The popup's cover when this state is picked (same size as /guides/find-your-club-cover.webp).
      await pg.setViewport({ width: 816, height: 1056, deviceScaleFactor: 440 / 816 });
      await pg.emulateMediaType("print");
      const el = await pg.$("article");
      await el.screenshot({ path: path.join(COVERS, `${s.slug}.webp`), type: "webp", quality: 82 });
    }
    if (pngDir && pngStates.has(s.slug)) {
      await pg.setViewport({ width: 816, height: 1056, deviceScaleFactor: 1.5 });
      await pg.emulateMediaType("print");
      const el = await pg.$("article");
      await el.screenshot({ path: path.join(pngDir, `${s.slug}-page-1.png`) });
    }
    await pg.close();
    if (fbDir) {
      const f2 = path.join(tmp, `${s.slug}-fb.html`);
      fs.writeFileSync(f2, fbHtml(s));
      const p2 = await browser.newPage();
      await p2.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
      await p2.goto(pathToFileURL(f2).href, { waitUntil: "load" });
      await p2.waitForFunction("window.__ready === true");
      await p2.evaluate("document.fonts.ready");
      await p2.screenshot({ path: path.join(fbDir, `${s.slug}.jpg`), type: "jpeg", quality: 88 });
      await p2.close();
    }
    const kb = Math.round(fs.statSync(pdf).size / 1024);
    const line = `${s.slug}: ${pages} pages, ${kb} KB, ${s.clubs.length} clubs, ${s.regions.length} metro areas${note ? ` (${note})` : ""}`;
    report.push(line);
    console.log(line);
  }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${report.length} PDFs in ${OUT}`);
