// Generated share card (og:image, 1200x630) for pages with no picture of their own: rankings,
// clubs and futsal listings without a photo, Canada college / HBCU / MLS NEXT pages and guest-play
// posts without a photo (src/lib/og.ts ogCardUrl). Made on request, never at build time, and cached.
//
// Background: public/og-cards/mgp-<group>.jpg (1200x630, navy on the left fading into the photo on
// the right; Neil makes these in ChatGPT). Until a group's file exists the card is plain navy.
// Guest-play cards never show a real player's photo (youth players): the group art only.
import { ImageResponse } from "next/og";
import { OG_CARD_GROUPS, type OgCardGroup } from "@/lib/og";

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

  const title = heading(name);
  const n = title.length;
  const size = n > 60 ? 46 : n > 44 ? 54 : n > 32 ? 62 : n > 22 ? 76 : 92;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: NAVY }}>
        {bg && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, objectFit: "cover" }} />
        )}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 640, height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", color: "#fff", fontSize: 22, fontWeight: 700, letterSpacing: 4, fontFamily: "sans-serif" }}>
            <div style={{ width: 56, height: 6, background: RED, marginRight: 18 }} />
            {kicker}
          </div>
          <div style={{ display: "flex", marginTop: 26, color: "#fff", fontSize: size, lineHeight: 1.02, fontFamily: oswald ? "Oswald" : "sans-serif", fontWeight: 700, textTransform: "uppercase" }}>
            {title}
          </div>
          {sub && <div style={{ display: "flex", marginTop: 24, color: "#e2e8f0", fontSize: 28, fontFamily: "sans-serif" }}>{sub}</div>}
          <div style={{ display: "flex", alignItems: "center", marginTop: 36, color: "#fff", fontSize: 26, fontWeight: 700, fontFamily: "sans-serif" }}>
            My<span style={{ color: RED }}>Guest</span>Players
          </div>
        </div>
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
