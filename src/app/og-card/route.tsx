// Generated share card (og:image, 1200x630) for pages with no picture of their own: rankings,
// clubs and futsal listings without a photo, Canada college / HBCU / MLS NEXT pages and guest-play
// posts without a photo (src/lib/og.ts ogCardUrl). Made on request, never at build time, and cached.
//
// Background: public/og-cards/mgp-<group>.jpg (1200x630, navy on the left fading into the photo on
// the right; Neil makes these in ChatGPT). Until a group's file exists the card is plain navy.
// Guest-play cards never show a real player's photo (youth players): the group art only.
import { ImageResponse } from "next/og";
import { OG_CARD_GROUPS, type OgCardGroup } from "@/lib/og";
import { genderedNames } from "@/lib/mgp-default-images";

const NAVY = "#0F3154";
const RED = "#DC373E";

let font: Promise<ArrayBuffer> | null = null;
// Background art per group, per server instance: data URL, or null when the file isn't there (yet).
const art = new Map<string, { at: number; src: string | null }>();
const ART_TTL = 10 * 60 * 1000;

async function background(origin: string, group: string): Promise<string | null> {
  const hit = art.get(group);
  if (hit && Date.now() - hit.at < ART_TTL) return hit.src;
  let src: string | null = null;
  try {
    const r = await fetch(`${origin}/og-cards/mgp-${group}.jpg`, { cache: "no-store" });
    const type = r.headers.get("content-type") || "";
    if (r.ok && type.startsWith("image/")) src = `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    src = null;
  }
  art.set(group, { at: Date.now(), src });
  return src;
}


const PHOTO_NAMES = ["01-girls-futsal","02-boys-futsal-keeper","03-girls-futsal-duel","04-boys-futsal-shot","05-boys-dribble","06-girls-strike","07-boys-duel","08-girls-goalkeeper","09-girls-celebration","10-coach-and-players"];
let photosP: Promise<{ name: string; src: string }[]> | null = null;
let logoP: Promise<string | null> | null = null;
async function dataUrl(u: string): Promise<string | null> {
  try {
    const r = await fetch(u, { cache: "force-cache" });
    const type = r.headers.get("content-type") || "";
    if (!r.ok || !type.startsWith("image/")) return null;
    return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch { return null; }
}
/** Stock soccer photos (JPG crops of the listing-inner set, public/og-cards/photos). */
function photoList(origin: string): Promise<{ name: string; src: string }[]> {
  photosP ??= fetch(`${origin}/og-cards/photos/index.json`).then((r) => r.ok ? r.json() as Promise<string[]> : PHOTO_NAMES.map((n) => `${n}.jpg`)).catch(() => PHOTO_NAMES.map((n) => `${n}.jpg`))
    .then(async (names) => (await Promise.all(names.map(async (n) => ({ name: n, src: await dataUrl(`${origin}/og-cards/photos/${n}`) })))).filter((x): x is { name: string; src: string } => !!x.src));
  return photosP;
}
function logoSrc(origin: string): Promise<string | null> {
  logoP ??= dataUrl(`${origin}/myguestplayers-assets/brand/wordmark-exact.png`);
  return logoP;
}

/** Headings end with a period (Neil's rule). */
function heading(t: string): string {
  const s = t.trim();
  return /[.!?]$/.test(s) ? s : `${s}.`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const group = url.searchParams.get("g") || "";
  if (!(group in OG_CARD_GROUPS)) return new Response("Not found", { status: 404 });
  const name = (url.searchParams.get("t") || "").replace(/\s+/g, " ").trim().slice(0, 90);
  if (!name) return new Response("Not found", { status: 404 });
  const sub = (url.searchParams.get("s") || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const kicker = OG_CARD_GROUPS[group as OgCardGroup].toUpperCase();
  const origin = url.origin;

  font ??= fetch(`${origin}/blog-fonts/oswald-700.ttf`).then((r) => {
    if (!r.ok) throw new Error(`font ${r.status}`);
    return r.arrayBuffer();
  });
  const [oswald, bg] = await Promise.all([font.catch(() => ((font = null), null)), background(origin, group)]);

  // Long titles are cut at a word with "..." (Neil 2026-12-26).
  const LIMIT = 48;
  const cut = name.length > LIMIT ? name.slice(0, LIMIT).replace(/[\s,;:.-]+\S*$/, "").replace(/[\s,;:.-]+$/, "") + "..." : null;
  const title = cut ?? heading(name);
  const n = title.length;
  const size = n > 60 ? 46 : n > 44 ? 54 : n > 32 ? 62 : n > 22 ? 76 : 92;

  // Light card (Neil 2026-12-26: no blend, light colors, navy headline, red subtext, simple for clubs):
  // text on the left, a stock soccer photo in a rounded frame on the right (never a real player's photo).
  const photos = await photoList(origin);
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  // Girls listings show a girls photo, boys a boys photo (Neil 2026-12-26).
  const pool = genderedNames(name, photos.map((p) => p.name)).map((nm) => photos.find((p) => p.name === nm)!.src);
  const photo = pool.length ? pool[h % pool.length] : null;
  const logo = await logoSrc(origin);
  const size2 = n > 60 ? 44 : n > 44 ? 52 : n > 32 ? 60 : n > 22 ? 70 : 84;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", background: "#F4F7FB", borderBottom: `12px solid ${RED}` }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 36px 0 64px", width: 660, height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", color: RED, fontSize: 22, fontWeight: 700, letterSpacing: 4, fontFamily: "sans-serif" }}>
            <div style={{ width: 48, height: 6, background: RED, marginRight: 16 }} />
            {kicker}
          </div>
          <div style={{ display: "flex", marginTop: 22, color: NAVY, fontSize: size2, lineHeight: 1.04, fontFamily: oswald ? "Oswald" : "sans-serif", fontWeight: 700, textTransform: "uppercase" }}>
            {title}
          </div>
          {sub && <div style={{ display: "flex", marginTop: 20, color: RED, fontSize: 30, fontWeight: 700, fontFamily: "sans-serif" }}>{sub}</div>}
          {logo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={logo} alt="" width={300} height={45} style={{ marginTop: 34, width: 300, height: 45 }} />
            : <div style={{ display: "flex", marginTop: 34, color: NAVY, fontSize: 28, fontWeight: 700, fontFamily: "sans-serif" }}>My<span style={{ color: RED }}>Guest</span>Players</div>}
        </div>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={480} height={360} style={{ width: 480, height: 360, objectFit: "cover", borderRadius: 24, border: "8px solid #fff", boxShadow: "0 10px 30px rgba(15,49,84,.18)" }} />
        )}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: oswald ? [{ name: "Oswald", data: oswald, weight: 700, style: "normal" }] : undefined,
      // A day at the edge (so new background art shows up within a day), then served stale while it refreshes.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
