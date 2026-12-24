// Share card (og:image, 1200x630) for the Girls Academy pages (Neil 2026-12-24): the GA art with a
// kicker, a big name in the magazine font (Oswald) and a line under it. Used by the club profile
// pages (/girls-academy/<club>/card) and the pillar (/girls-academy/card). A club card also shows the
// club crest (PNG twin of the webp crest: the og renderer cannot read webp); no crest, no circle.
import { ImageResponse } from "next/og";
import { GA_ART } from "@/data/ga-profiles";

let font: Promise<ArrayBuffer> | null = null;

async function crestData(url: string): Promise<string | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return `data:image/png;base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function gaCard(req: Request, title: string, line: string, crest?: string): Promise<Response> {
  const crestSrc = crest ? await crestData(crest) : null;
  const origin = new URL(req.url).origin;
  font ??= fetch(`${origin}/blog-fonts/oswald-700.ttf`).then((r) => {
    if (!r.ok) throw new Error(`font ${r.status}`);
    return r.arrayBuffer();
  });
  let oswald: ArrayBuffer | null = null;
  try { oswald = await font; } catch { font = null; }
  const n = title.length;
  const size = n > 26 ? 66 : n > 17 ? 84 : 104;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#082036" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GA_ART.generic} alt="" width={1200} height={675} style={{ position: "absolute", left: 0, top: -22, width: 1200, height: 675, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(90deg, rgba(8,32,54,.92) 0%, rgba(8,32,54,.6) 45%, rgba(8,32,54,0) 72%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 760, height: "100%" }}>
          {crestSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={crestSrc} alt="" width={120} height={120} style={{ width: 120, height: 120, borderRadius: 60, marginBottom: 26 }} />
          )}
          <div style={{ display: "flex", alignItems: "center", color: "#fff", fontSize: 26, fontWeight: 700, letterSpacing: 6, fontFamily: "sans-serif" }}>
            <div style={{ width: 56, height: 6, background: "#dc373e", marginRight: 18 }} />
            GIRLS ACADEMY · 2026–27
          </div>
          <div style={{ display: "flex", marginTop: 26, color: "#fff", fontSize: size, lineHeight: 0.95, fontFamily: oswald ? "Oswald" : "sans-serif", fontWeight: 700, textTransform: "uppercase", transform: "skewX(-8deg)" }}>
            {title}
          </div>
          <div style={{ display: "flex", marginTop: 26, color: "#e2e8f0", fontSize: 30, fontFamily: "sans-serif" }}>{line}</div>
          <div style={{ display: "flex", marginTop: 34, color: "#fff", fontSize: 24, fontWeight: 700, fontFamily: "sans-serif" }}>MyGuestPlayers</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: oswald ? [{ name: "Oswald", data: oswald, weight: 700, style: "normal" }] : undefined,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400" },
    },
  );
}
