// Share card (og:image, 1200x630) for the youth soccer camp pages (Neil 2026-12-24): the generic camp
// picture (photo side of Neil's ChatGPT art) with the camp name in Oswald, kicker and place/when line.
import { ImageResponse } from "next/og";
import { CAMP_ART, camp, campPlace, campType, campWhen } from "@/data/camps";

type Ctx = { params: Promise<{ slug: string }> };

let font: Promise<ArrayBuffer> | null = null;

export async function GET(req: Request, { params }: Ctx) {
  const { slug } = await params;
  const c = camp(slug);
  if (!c) return new Response("Not found", { status: 404 });
  const origin = new URL(req.url).origin;
  font ??= fetch(`${origin}/blog-fonts/oswald-700.ttf`).then((r) => {
    if (!r.ok) throw new Error(`font ${r.status}`);
    return r.arrayBuffer();
  });
  let oswald: ArrayBuffer | null = null;
  try { oswald = await font; } catch { font = null; }
  const n = c.n.length;
  const size = n > 44 ? 50 : n > 34 ? 56 : n > 26 ? 66 : n > 17 ? 84 : 104;
  const line = [campPlace(c), c.d27 ? campWhen(c) : c.ag ? `Ages ${c.ag}` : ""].filter(Boolean).join(" · ");
  const kicker = campType(c).one.toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#082036" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${origin}${CAMP_ART.genericSocial}`} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(90deg, rgba(8,32,54,.92) 0%, rgba(8,32,54,.75) 45%, rgba(8,32,54,0) 75%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 820, height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", color: "#fff", fontSize: 24, fontWeight: 700, letterSpacing: 5, fontFamily: "sans-serif" }}>
            <div style={{ width: 56, height: 6, background: "#dc373e", marginRight: 18 }} />
            {kicker} · 2026–27
          </div>
          <div style={{ display: "flex", marginTop: 26, color: "#fff", fontSize: size, lineHeight: 0.95, fontFamily: oswald ? "Oswald" : "sans-serif", fontWeight: 700, textTransform: "uppercase", transform: "skewX(-8deg)" }}>
            {c.n}
          </div>
          {line && <div style={{ display: "flex", marginTop: 26, color: "#e2e8f0", fontSize: 28, fontFamily: "sans-serif" }}>{line}</div>}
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
