// Share card (og:image, 1200x630) for ECNL club profile pages without their own art (Neil 2026-12-24):
// the generic ECNL picture with the club name in the magazine font (Oswald), kicker and rank line.
// Clubs with Neil's header art use its -social.jpg instead (see the profile page metadata).
import { ImageResponse } from "next/og";
import { ECNL_GENERIC_ART, ECNL_LABEL, ecnlPlace, ecnlProfile, ecnlProfiles } from "@/data/ecnl-profiles";

type Ctx = { params: Promise<{ side: string; club: string }> };

let font: Promise<ArrayBuffer> | null = null;

export async function GET(req: Request, { params }: Ctx) {
  const { side, club: slug } = await params;
  const club = ecnlProfile(side, slug);
  if (!club) return new Response("Not found", { status: 404 });
  const s = side as "girls" | "boys";
  const origin = new URL(req.url).origin;
  font ??= fetch(`${origin}/blog-fonts/oswald-700.ttf`).then((r) => {
    if (!r.ok) throw new Error(`font ${r.status}`);
    return r.arrayBuffer();
  });
  let oswald: ArrayBuffer | null = null;
  try { oswald = await font; } catch { font = null; }
  const n = club.n.length;
  const size = n > 26 ? 66 : n > 17 ? 84 : 104;
  const line = [`#${club.r} of ${ecnlProfiles(s).length} · ${ECNL_LABEL[s]}`, ecnlPlace(club)].filter(Boolean).join(" · ");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#082036" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ECNL_GENERIC_ART[s]} alt="" width={1200} height={675} style={{ position: "absolute", left: 0, top: -22, width: 1200, height: 675, objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(90deg, rgba(8,32,54,.92) 0%, rgba(8,32,54,.6) 45%, rgba(8,32,54,0) 72%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 760, height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", color: "#fff", fontSize: 26, fontWeight: 700, letterSpacing: 6, fontFamily: "sans-serif" }}>
            <div style={{ width: 56, height: 6, background: "#dc373e", marginRight: 18 }} />
            {ECNL_LABEL[s].toUpperCase()} · 2026–27
          </div>
          <div style={{ display: "flex", marginTop: 26, color: "#fff", fontSize: size, lineHeight: 0.95, fontFamily: oswald ? "Oswald" : "sans-serif", fontWeight: 700, textTransform: "uppercase", transform: "skewX(-8deg)" }}>
            {club.n}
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
